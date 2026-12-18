import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SendHorizonal, Paperclip, X, Copy, Check, SquarePen, FileText, Search, ListChecks, Layers, BookOpen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "../utils/toast";
import api from "../config/api";
import { EMPTY, MAIN_THREAD, getDraft, setDraft, useAi } from "../context/AiContext";
import QuotaBadge from "../components/QuotaBadge";
import { semesterLabel } from "../utils/materialMeta";

const MAX_CHARS = 2000;

const QUICK_ACTIONS = [
    { mode: "summary", label: "Summarize", icon: BookOpen, text: "Summarize this material" },
    { mode: "quiz", label: "Make a quiz", icon: ListChecks, text: "Make a quiz from this material" },
    { mode: "flashcards", label: "Flashcards", icon: Layers, text: "Make flashcards from this material" },
];

const SUGGESTIONS = [
    "Explain a concept in simple words, with an example",
    "Compare two topics in a table",
    "Make a 7-day revision plan for my exam",
];

const Chat = () => {
    const [params, setParams] = useSearchParams();
    const { threads, send, reset, setAttachment, usage } = useAi();
    const thread = threads[MAIN_THREAD] || EMPTY;
    const { messages, loading, attachment: material } = thread;

    const [input, setInput] = useState(() => getDraft(MAIN_THREAD));
    const [confirmNew, setConfirmNew] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerQuery, setPickerQuery] = useState("");
    const [pickerResults, setPickerResults] = useState([]);
    const [pickerLoading, setPickerLoading] = useState(false);
    const [copiedId, setCopiedId] = useState(null);
    const scrollRef = useRef(null);
    const textareaRef = useRef(null);
    const firstScroll = useRef(true);

    // A link like /chat?material=<id>&title=<name> attaches that note once.
    useEffect(() => {
        const id = params.get("material");
        if (!id) return;
        setAttachment(MAIN_THREAD, { _id: id, title: params.get("title") || "Selected material" });
        setParams({}, { replace: true });
    }, [params, setParams, setAttachment]);

    // Stay at the bottom as the conversation grows. Jump instantly on the first paint.
    useLayoutEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior: firstScroll.current ? "auto" : "smooth" });
        firstScroll.current = false;
    }, [messages.length, loading]);

    // Keep the draft if the student leaves this page and comes back.
    useEffect(() => { setDraft(MAIN_THREAD, input); }, [input]);

    // Grow the box with the text, up to a limit.
    useLayoutEffect(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    }, [input]);

    // Debounced search for the attach picker. With nothing typed it lists the newest notes.
    useEffect(() => {
        if (!pickerOpen) return;
        setPickerLoading(true);
        const t = setTimeout(async () => {
            try {
                const res = await api.get("/materials", { params: { search: pickerQuery, limit: 8 } });
                setPickerResults(Array.isArray(res.data) ? res.data : res.data?.materials || []);
            } catch {
                setPickerResults([]);
            } finally {
                setPickerLoading(false);
            }
        }, 300);
        return () => clearTimeout(t);
    }, [pickerQuery, pickerOpen]);

    const submit = ({ text, mode = "chat" } = {}) => {
        const value = (text ?? input).trim();
        if (loading) return;
        if (mode === "chat" && !value) return;
        send(MAIN_THREAD, { text: value, mode, materialId: material?._id, materialTitle: material?.title });
        if (text === undefined) setInput("");
    };

    const copy = async (text, id) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedId(id);
            setTimeout(() => setCopiedId(null), 1500);
        } catch {
            toast.error("Couldn't copy to the clipboard");
        }
    };

    const pickMaterial = (m) => {
        setAttachment(MAIN_THREAD, { _id: m._id, title: m.title });
        setPickerOpen(false);
        setPickerQuery("");
    };

    const startNew = () => {
        reset(MAIN_THREAD);
        setInput("");
        setConfirmNew(false);
    };

    const canStartNew = messages.length > 0 || !!material;

    return (
        // main already has top/bottom padding; the footer is hidden on this page, so this fits the screen exactly.
        <div className="max-w-3xl mx-auto h-[calc(100dvh-6.5rem)] flex flex-col pt-4">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                    <h1 className="text-2xl font-semibold leading-tight">AI Assistant</h1>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Ask anything, or attach a note and let AI work on it.</p>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <QuotaBadge />
                    {confirmNew ? (
                        <div className="flex items-center gap-1.5" role="alertdialog" aria-label="Start a new chat?">
                            <span className="text-xs text-gray-600 dark:text-gray-400">Clear this conversation?</span>
                            <button type="button" onClick={() => setConfirmNew(false)} className="btn-ghost !py-1 !px-2 !text-xs">Keep it</button>
                            <button type="button" onClick={startNew} className="btn-primary !py-1 !px-2.5 !text-xs">New chat</button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => (messages.length > 0 ? setConfirmNew(true) : startNew())}
                            disabled={!canStartNew}
                            className="btn-secondary !py-1.5 !px-3 !text-xs"
                        >
                            <SquarePen size={14} /> New chat
                        </button>
                    )}
                </div>
            </div>

            {/* Conversation */}
            <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 p-4 sm:p-6 space-y-4">
                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center gap-5 px-2">
                        <div>
                            <h2 className="text-xl font-semibold">What are we studying today?</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-md">
                                Attach any PDF or image from MindStash to get a summary, a quiz or flashcards. Or just ask a question.
                            </p>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                            {SUGGESTIONS.map((s) => (
                                <button
                                    type="button"
                                    key={s}
                                    onClick={() => submit({ text: s })}
                                    className="text-sm px-3 py-2 rounded-md border border-gray-200 dark:border-white/10 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition text-left"
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {messages.map((msg, idx) => {
                    const id = msg.id || idx;
                    return (
                        <div key={id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                            <div className="max-w-[88%] group">
                                {msg.material && msg.role === "user" && (
                                    <div className="flex items-center gap-1 justify-end text-[11px] text-gray-500 mb-1">
                                        <FileText size={12} /> {msg.material}
                                    </div>
                                )}
                                <div
                                    className={`px-4 py-3 rounded-lg text-sm leading-relaxed break-words ${msg.role === "user"
                                        ? "bg-indigo-600 text-white"
                                        : msg.isError
                                            ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-500/20"
                                            : "bg-gray-100 dark:bg-white/5"
                                        }`}
                                >
                                    <div className={`prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-table:text-xs ${msg.role === "user" ? "prose-invert" : "dark:prose-invert"}`}>
                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text || "(quick action)"}</ReactMarkdown>
                                    </div>
                                </div>
                                {msg.role === "ai" && msg.cached && (
                                    <span className="mt-1 ml-1 inline-block text-[11px] text-indigo-700 dark:text-indigo-300">Loaded from cache. This didn't use your daily limit.</span>
                                )}
                                {msg.role === "ai" && !msg.isError && (
                                    <button
                                        type="button"
                                        onClick={() => copy(msg.text, id)}
                                        className="mt-1 ml-1 flex items-center gap-1 text-[11px] text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition"
                                    >
                                        {copiedId === id ? <Check size={12} /> : <Copy size={12} />}
                                        {copiedId === id ? "Copied" : "Copy"}
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}

                {loading && (
                    <div className="flex justify-start">
                        <div className="px-4 py-3 rounded-lg bg-gray-100 dark:bg-white/5 flex items-center gap-1.5" role="status" aria-label="The assistant is writing a reply">
                            {[0, 150, 300].map((d) => (
                                <span key={d} className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                            ))}
                            {material && <span className="ml-2 text-xs text-gray-500">Reading {material.title}…</span>}
                        </div>
                    </div>
                )}
            </div>

            {/* Composer */}
            <div className="mt-3 relative">
                {pickerOpen && (
                    <div className="absolute bottom-full mb-2 left-0 right-0 sm:right-auto sm:w-96 surface !shadow-xl z-20 overflow-hidden">
                        <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-200 dark:border-white/10">
                            <Search size={16} className="text-gray-400" />
                            <input
                                autoFocus
                                value={pickerQuery}
                                onChange={(e) => setPickerQuery(e.target.value)}
                                placeholder="Search notes to attach"
                                className="flex-1 bg-transparent text-sm outline-none"
                            />
                            <button type="button" onClick={() => setPickerOpen(false)} aria-label="Close"><X size={16} className="text-gray-400" /></button>
                        </div>
                        <ul className="max-h-60 overflow-y-auto">
                            {pickerLoading && <li className="px-3 py-3 text-sm text-gray-500">{pickerQuery.trim() ? "Searching…" : "Loading recent notes…"}</li>}
                            {!pickerLoading && pickerResults.length === 0 && <li className="px-3 py-3 text-sm text-gray-500">No notes found</li>}
                            {pickerResults.map((m) => (
                                <li key={m._id}>
                                    <button type="button" onClick={() => pickMaterial(m)} className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/5 transition">
                                        <div className="text-sm font-medium truncate">{m.title}</div>
                                        <div className="text-xs text-gray-500">{[m.subject, `${m.program} ${m.branch}`, semesterLabel(m.semester), m.fileType?.toUpperCase()].filter(Boolean).join(" · ")}</div>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {material && (
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 text-xs bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20 rounded-full pl-2.5 pr-1.5 py-1 max-w-full">
                            <FileText size={13} />
                            <span className="truncate max-w-[200px]">{material.title}</span>
                            <button type="button" onClick={() => setAttachment(MAIN_THREAD, null)} aria-label="Remove attached note" className="hover:text-red-500"><X size={13} /></button>
                        </span>
                        {QUICK_ACTIONS.map(({ mode, label, icon: Icon, text }) => (
                            <button
                                type="button"
                                key={mode}
                                disabled={loading}
                                onClick={() => submit({ text, mode })}
                                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-gray-200 dark:border-white/10 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition disabled:opacity-50"
                            >
                                <Icon size={13} /> {label}
                            </button>
                        ))}
                    </div>
                )}

                <div className="flex items-end gap-2 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-gray-900 px-3 py-2 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition">
                    <button
                        type="button"
                        onClick={() => setPickerOpen((o) => !o)}
                        title="Attach a note"
                        aria-label="Attach a note"
                        className="p-2 rounded-md text-gray-500 hover:text-indigo-600 hover:bg-gray-100 dark:hover:bg-white/5 transition"
                    >
                        <Paperclip size={18} />
                    </button>
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        value={input}
                        maxLength={MAX_CHARS}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                submit();
                            }
                        }}
                        aria-label="Message"
                        placeholder={material ? "Ask about this note…" : "Ask something academic…"}
                        className="flex-1 resize-none bg-transparent outline-none text-sm py-2 max-h-32 placeholder:text-gray-400"
                    />
                    <button
                        type="button"
                        onClick={() => submit()}
                        disabled={loading || !input.trim()}
                        aria-label="Send"
                        className="p-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-md text-white transition disabled:opacity-40"
                    >
                        <SendHorizonal size={18} />
                    </button>
                </div>
                <p className="text-[11px] text-gray-400 text-center mt-2">
                    AI can make mistakes. Check important facts against your syllabus.
                    {usage?.remaining === 0 && <span className="text-red-600 dark:text-red-400"> You've used today's requests; the limit resets at 5:30 AM IST.</span>}
                </p>
            </div>
        </div>
    );
};

export default Chat;
