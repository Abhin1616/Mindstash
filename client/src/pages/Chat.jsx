import React, { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { SendHorizonal, Paperclip, X, Copy, Check, Trash2, FileText, Search, ListChecks, Layers, BookOpen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import api from "../config/api";
import { studyToMarkdown } from "../utils/studyParse";

const MAX_CHARS = 2000;

const QUICK_ACTIONS = [
    { mode: "summary", label: "Summarize", icon: BookOpen, text: "Summarize this material" },
    { mode: "quiz", label: "Make a quiz", icon: ListChecks, text: "Make a quiz from this material" },
    { mode: "flashcards", label: "Flashcards", icon: Layers, text: "Make flashcards from this material" },
];

const SUGGESTIONS = [
    "Explain deadlock in operating systems with an example",
    "Difference between TCP and UDP",
    "Give me a 7-day revision plan for DBMS",
];

const Chat = () => {
    const [params] = useSearchParams();
    const [usage, setUsage] = useState(null); // { remaining, limit }
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [material, setMaterial] = useState(
        params.get("material") ? { _id: params.get("material"), title: params.get("title") || "Selected material" } : null
    );
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerQuery, setPickerQuery] = useState("");
    const [pickerResults, setPickerResults] = useState([]);
    const [pickerLoading, setPickerLoading] = useState(false);
    const [copiedIdx, setCopiedIdx] = useState(null);
    const scrollRef = useRef(null);

    useEffect(() => {
        const el = scrollRef.current;
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }, [messages, loading]);

    // Debounced material search for the picker.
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

    useEffect(() => {
        api.get("/ai-usage").then((r) => setUsage(r.data)).catch(() => {});
    }, []);

    const send = async ({ text, mode = "chat" }) => {
        const trimmed = (text ?? input).trim();
        if (loading) return;
        if (mode === "chat" && !trimmed) return;

        const history = messages.map((m) => ({ role: m.role, text: m.text }));
        setMessages((prev) => [...prev, { role: "user", text: trimmed, material: material?.title }]);
        setInput("");
        setLoading(true);

        try {
            const res = await api.post("/ask-ai", {
                message: mode === "chat" ? trimmed : "",
                mode,
                history,
                materialId: material?._id,
            });
            const reply = res.data?.reply ? studyToMarkdown(mode, res.data.reply) : "I couldn't come up with an answer.";
            setMessages((prev) => [...prev, { role: "ai", text: reply, cached: res.data?.cached }]);
            if (typeof res.data?.remaining === "number") setUsage((u) => ({ ...(u || {}), remaining: res.data.remaining }));
        } catch (err) {
            const msg = err.response?.data?.error || "Something went wrong while talking to the AI.";
            setMessages((prev) => [...prev, { role: "ai", text: msg, isError: true }]);
            if (typeof err.response?.data?.remaining === "number") setUsage((u) => ({ ...(u || {}), remaining: err.response.data.remaining }));
        } finally {
            setLoading(false);
        }
    };

    const copy = async (text, idx) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedIdx(idx);
            setTimeout(() => setCopiedIdx(null), 1500);
        } catch {
            toast.error("Couldn't copy");
        }
    };

    const pickMaterial = (m) => {
        setMaterial({ _id: m._id, title: m.title });
        setPickerOpen(false);
        setPickerQuery("");
    };

    return (
        <div className="max-w-3xl mx-auto h-[calc(100vh-6rem)] flex flex-col pt-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold leading-tight">Study assistant</h1>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">Ask anything, or attach a note and let AI work on it</p>
                    </div>
                </div>
                {usage && typeof usage.remaining === "number" && (
                    <span
                        title="Summaries, quizzes and flashcards that were already generated for a note are free and don't count."
                        className={`text-xs ${usage.remaining === 0 ? "text-red-600" : "text-gray-500 dark:text-gray-400"}`}
                    >
                        {usage.remaining}{usage.limit ? `/${usage.limit}` : ""} AI requests left today
                    </span>
                )}
                {messages.length > 0 && (
                    <button
                        onClick={() => setMessages([])}
                        className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-red-500 transition px-2 py-1 rounded-lg"
                    >
                        <Trash2 size={14} /> Clear
                    </button>
                )}
            </div>

            {/* Chat window */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/60 p-4 sm:p-6 space-y-4">
                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center gap-5 px-2">
                        <div>
                            <h2 className="text-xl font-semibold">What are we studying today?</h2>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 max-w-md">
                                Attach any PDF or image from MindStash to get a summary, a quiz or flashcards. Or just ask a question.
                            </p>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                            {SUGGESTIONS.map((s) => (
                                <button
                                    key={s}
                                    onClick={() => send({ text: s })}
                                    className="text-sm px-3 py-2 rounded-xl border border-zinc-200 dark:border-white/10 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition text-left"
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className="max-w-[88%] group">
                            {msg.material && msg.role === "user" && (
                                <div className="flex items-center gap-1 justify-end text-[11px] text-zinc-500 mb-1">
                                    <FileText size={12} /> {msg.material}
                                </div>
                            )}
                            <div
                                className={`px-4 py-3 rounded-2xl text-sm leading-relaxed break-words ${msg.role === "user"
                                        ? "bg-indigo-600 text-white rounded-br-md"
                                        : msg.isError
                                            ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-500/20 rounded-bl-md"
                                            : "bg-zinc-100 dark:bg-zinc-800 rounded-bl-md"
                                    }`}
                            >
                                <div className={`prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-table:text-xs ${msg.role === "user" ? "prose-invert" : "dark:prose-invert"}`}>
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text || "(quick action)"}</ReactMarkdown>
                                </div>
                            </div>
                            {msg.role === "ai" && msg.cached && (
                                <span className="mt-1 ml-1 inline-block text-[11px] text-green-700 dark:text-green-400">Instant: saved earlier, didn't use your quota</span>
                            )}
                            {msg.role === "ai" && !msg.isError && (
                                <button
                                    onClick={() => copy(msg.text, idx)}
                                    className="mt-1 ml-1 flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 opacity-0 group-hover:opacity-100 transition"
                                >
                                    {copiedIdx === idx ? <Check size={12} /> : <Copy size={12} />}
                                    {copiedIdx === idx ? "Copied" : "Copy"}
                                </button>
                            )}
                        </div>
                    </div>
                ))}

                {loading && (
                    <div className="flex justify-start">
                        <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-zinc-100 dark:bg-zinc-800 flex items-center gap-1.5" aria-label="AI is thinking">
                            {[0, 150, 300].map((d) => (
                                <span key={d} className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                            ))}
                            {material && <span className="ml-2 text-xs text-zinc-500">Reading {material.title}…</span>}
                        </div>
                    </div>
                )}
            </div>

            {/* Composer */}
            <div className="mt-3 relative">
                {pickerOpen && (
                    <div className="absolute bottom-full mb-2 left-0 right-0 sm:right-auto sm:w-96 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-xl z-20 overflow-hidden">
                        <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-200 dark:border-white/10">
                            <Search size={16} className="text-zinc-400" />
                            <input
                                autoFocus
                                value={pickerQuery}
                                onChange={(e) => setPickerQuery(e.target.value)}
                                placeholder="Search materials to attach…"
                                className="flex-1 bg-transparent text-sm outline-none"
                            />
                            <button onClick={() => setPickerOpen(false)} aria-label="Close"><X size={16} className="text-zinc-400" /></button>
                        </div>
                        <ul className="max-h-60 overflow-y-auto">
                            {pickerLoading && <li className="px-3 py-3 text-sm text-zinc-500">Searching…</li>}
                            {!pickerLoading && pickerResults.length === 0 && <li className="px-3 py-3 text-sm text-zinc-500">No materials found</li>}
                            {pickerResults.map((m) => (
                                <li key={m._id}>
                                    <button onClick={() => pickMaterial(m)} className="w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-white/5 transition">
                                        <div className="text-sm font-medium truncate">{m.title}</div>
                                        <div className="text-xs text-zinc-500">{m.program} · {m.branch} · Sem {m.semester} · {m.fileType?.toUpperCase()}</div>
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
                            <button onClick={() => setMaterial(null)} aria-label="Remove material" className="hover:text-red-500"><X size={13} /></button>
                        </span>
                        {QUICK_ACTIONS.map(({ mode, label, icon: Icon, text }) => (
                            <button
                                key={mode}
                                disabled={loading}
                                onClick={() => send({ text, mode })}
                                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-zinc-200 dark:border-white/10 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition disabled:opacity-50"
                            >
                                <Icon size={13} /> {label}
                            </button>
                        ))}
                    </div>
                )}

                <div className="flex items-end gap-2 rounded-2xl border border-zinc-300 dark:border-white/15 bg-white dark:bg-zinc-900 px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500/40 transition">
                    <button
                        onClick={() => setPickerOpen((o) => !o)}
                        title="Attach a material"
                        className="p-2 rounded-lg text-zinc-500 hover:text-indigo-600 hover:bg-zinc-100 dark:hover:bg-white/5 transition"
                    >
                        <Paperclip size={18} />
                    </button>
                    <textarea
                        rows={1}
                        value={input}
                        maxLength={MAX_CHARS}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                send({});
                            }
                        }}
                        placeholder={material ? "Ask about this material…" : "Ask something academic…"}
                        className="flex-1 resize-none bg-transparent outline-none text-sm py-2 max-h-32 placeholder:text-zinc-400"
                    />
                    <button
                        onClick={() => send({})}
                        disabled={loading || !input.trim()}
                        aria-label="Send"
                        className="p-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-white transition disabled:opacity-40"
                    >
                        <SendHorizonal size={18} />
                    </button>
                </div>
                <p className="text-[11px] text-zinc-400 text-center mt-2">AI can make mistakes. Check important facts against your syllabus.</p>
            </div>
        </div>
    );
};

export default Chat;
