import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { FileText, ListChecks, Layers, MessageSquare, Loader2, RotateCcw, ChevronLeft, ChevronRight, Send, Shuffle, Check, X } from "lucide-react";
import api from "../config/api";
import { parseStudy } from "../utils/studyParse";

const TABS = [
    { id: "summary", label: "Summary", icon: FileText, cta: "Summarize this note", hint: "Overview, key topics, definitions and likely exam questions." },
    { id: "quiz", label: "Quiz", icon: ListChecks, cta: "Quiz me", hint: "8 multiple-choice questions with explanations." },
    { id: "flashcards", label: "Cards", icon: Layers, cta: "Make flashcards", hint: "12 flip cards for quick revision." },
    { id: "ask", label: "Ask", icon: MessageSquare },
];

const errText = (err) => err.response?.data?.error || "Something went wrong. Try again.";

function Quiz({ questions, onReset }) {
    const [i, setI] = useState(0);
    const [picked, setPicked] = useState(null);
    const [score, setScore] = useState(0);
    const [done, setDone] = useState(false);
    const q = questions[i];
    const letters = "ABCDEFGH";

    const choose = (idx) => {
        if (picked !== null) return;
        setPicked(idx);
        if (idx === q.answer) setScore((s) => s + 1);
    };
    const next = () => {
        if (i + 1 >= questions.length) setDone(true);
        else { setI(i + 1); setPicked(null); }
    };
    const restart = () => { setI(0); setPicked(null); setScore(0); setDone(false); };

    if (done) {
        return (
            <div className="text-center py-10">
                <p className="eyebrow">Your score</p>
                <p className="mt-1 text-5xl font-semibold tabular-nums">{score}<span className="text-gray-400">/{questions.length}</span></p>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    {score === questions.length ? "Perfect." : score >= questions.length * 0.6 ? "Solid. Review the ones you missed." : "Worth another pass through the note."}
                </p>
                <div className="mt-5 flex justify-center gap-2">
                    <button onClick={restart} className="btn-primary"><RotateCcw size={15} /> Try again</button>
                    <button onClick={onReset} className="btn-secondary">Done</button>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-2">
                <span>Question {i + 1} of {questions.length}</span>
                <span className="tabular-nums">Score {score}</span>
            </div>
            <div className="h-1 rounded bg-gray-200 dark:bg-white/10 mb-4 overflow-hidden"><div className="h-full bg-indigo-600 transition-all" style={{ width: `${(i / questions.length) * 100}%` }} /></div>
            <p className="font-medium leading-snug">{q.q}</p>
            <div className="mt-3 space-y-2">
                {q.options.map((o, idx) => {
                    const isAnswer = idx === q.answer;
                    const show = picked !== null;
                    const cls = !show
                        ? "border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5"
                        : isAnswer
                            ? "border-green-500 bg-green-50 dark:bg-green-500/10"
                            : idx === picked
                                ? "border-red-400 bg-red-50 dark:bg-red-500/10"
                                : "border-gray-200 dark:border-white/10 opacity-60";
                    return (
                        <button key={idx} onClick={() => choose(idx)} disabled={show} className={`w-full flex items-start gap-3 text-left text-sm rounded-md border px-3 py-2.5 transition ${cls}`}>
                            <span className="font-mono text-xs mt-0.5 text-gray-500 shrink-0">{letters[idx]}</span>
                            <span className="flex-1">{o}</span>
                            {show && isAnswer && <Check size={16} className="text-green-600 shrink-0 mt-0.5" />}
                            {show && idx === picked && !isAnswer && <X size={16} className="text-red-500 shrink-0 mt-0.5" />}
                        </button>
                    );
                })}
            </div>
            {picked !== null && (
                <div className="mt-3">
                    {q.explanation && <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{q.explanation}</p>}
                    <button onClick={next} className="btn-primary mt-3">{i + 1 >= questions.length ? "See score" : "Next question"}</button>
                </div>
            )}
        </div>
    );
}

function Flashcards({ cards: initial }) {
    const [cards, setCards] = useState(initial);
    const [i, setI] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const go = (d) => { setFlipped(false); setI((x) => (x + d + cards.length) % cards.length); };
    const shuffle = () => { setFlipped(false); setI(0); setCards([...cards].sort(() => Math.random() - 0.5)); };
    const c = cards[i];

    return (
        <div>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-3">
                <span>Card {i + 1} of {cards.length}</span>
                <button onClick={shuffle} className="inline-flex items-center gap-1 hover:text-gray-900 dark:hover:text-white"><Shuffle size={13} /> Shuffle</button>
            </div>
            <button
                onClick={() => setFlipped((f) => !f)}
                className="w-full min-h-[220px] rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-950 px-5 py-6 text-center flex flex-col items-center justify-center hover:border-gray-300 dark:hover:border-white/20 transition"
                aria-label="Flip card"
            >
                <span className="eyebrow mb-3">{flipped ? "Answer" : "Question"}</span>
                <span className={`leading-relaxed ${flipped ? "text-base" : "text-lg font-medium"}`}>{flipped ? c.back : c.front}</span>
                {!flipped && <span className="mt-4 text-xs text-gray-400">Click to flip</span>}
            </button>
            <div className="mt-3 flex items-center justify-between">
                <button onClick={() => go(-1)} className="btn-secondary" aria-label="Previous card"><ChevronLeft size={16} /></button>
                <button onClick={() => setFlipped((f) => !f)} className="btn-ghost">{flipped ? "Show question" : "Show answer"}</button>
                <button onClick={() => go(1)} className="btn-secondary" aria-label="Next card"><ChevronRight size={16} /></button>
            </div>
        </div>
    );
}

function Ask({ materialId }) {
    const [msgs, setMsgs] = useState([]);
    const [input, setInput] = useState("");
    const [busy, setBusy] = useState(false);
    const box = useRef(null);

    useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [msgs, busy]);

    const send = async (e) => {
        e.preventDefault();
        const text = input.trim();
        if (!text || busy) return;
        const history = msgs.map((m) => ({ role: m.role, text: m.text }));
        setMsgs((p) => [...p, { role: "user", text }]);
        setInput(""); setBusy(true);
        try {
            const res = await api.post("/ask-ai", { message: text, mode: "chat", history, materialId });
            setMsgs((p) => [...p, { role: "ai", text: res.data?.reply || "No answer." }]);
        } catch (err) {
            setMsgs((p) => [...p, { role: "ai", text: errText(err), error: true }]);
        } finally { setBusy(false); }
    };

    const suggestions = ["Explain the hardest part simply", "What are the 5 most important points?", "Give me a 10-minute revision plan"];

    return (
        <div className="flex flex-col h-full min-h-[320px]">
            <div ref={box} className="flex-1 overflow-y-auto space-y-3 pr-1">
                {msgs.length === 0 && (
                    <div className="pt-2">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Ask anything about this note. Answers are based on the file.</p>
                        <div className="mt-3 flex flex-col gap-2 items-start">
                            {suggestions.map((s) => (
                                <button key={s} onClick={() => setInput(s)} className="tag !px-2.5 !py-1.5 !text-sm hover:bg-gray-200 dark:hover:bg-white/20 text-left">{s}</button>
                            ))}
                        </div>
                    </div>
                )}
                {msgs.map((m, i) => (
                    <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                        <div className={`max-w-[92%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "bg-indigo-600 text-white" : m.error ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300" : "bg-gray-100 dark:bg-white/5"}`}>
                            {m.role === "user" ? m.text : (
                                <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-headings:my-2 prose-table:text-xs">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                {busy && <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 size={14} className="animate-spin" /> Reading the note…</div>}
            </div>
            <form onSubmit={send} className="mt-3 flex gap-2">
                <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} placeholder="Ask about this note…" className="input" />
                <button className="btn-primary !px-3" disabled={busy || !input.trim()} aria-label="Send"><Send size={16} /></button>
            </form>
        </div>
    );
}

export default function StudyPanel({ material, loggedIn }) {
    const [tab, setTab] = useState("summary");
    const [data, setData] = useState({});      // { summary: text, quiz: [...], flashcards: [...] }
    const [loading, setLoading] = useState(null);
    const [error, setError] = useState("");
    const [usage, setUsage] = useState(null);
    const [cached, setCached] = useState({});

    useEffect(() => { setData({}); setError(""); setTab("summary"); }, [material._id]);
    useEffect(() => {
        if (!loggedIn) return;
        api.get("/ai-usage").then((r) => setUsage(r.data)).catch(() => { });
    }, [loggedIn]);

    const generate = async (mode) => {
        setLoading(mode); setError("");
        try {
            const res = await api.post("/ask-ai", { mode, materialId: material._id, history: [] });
            const reply = res.data?.reply || "";
            const value = mode === "summary" ? reply : parseStudy(mode, reply);
            if (!value) throw { response: { data: { error: "The AI gave an unusable answer. Try again." } } };
            setData((d) => ({ ...d, [mode]: value }));
            setCached((c) => ({ ...c, [mode]: !!res.data?.cached }));
            if (typeof res.data?.remaining === "number") setUsage((u) => ({ ...(u || {}), remaining: res.data.remaining }));
        } catch (err) {
            setError(errText(err));
            if (typeof err.response?.data?.remaining === "number") setUsage((u) => ({ ...(u || {}), remaining: err.response.data.remaining }));
        } finally { setLoading(null); }
    };

    const clear = (mode) => setData((d) => { const n = { ...d }; delete n[mode]; return n; });
    const active = TABS.find((t) => t.id === tab);

    if (!loggedIn) {
        return (
            <div className="surface p-6 text-center">
                <span className="mx-auto mb-3 grid place-items-center h-10 w-10 rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300"><Layers size={18} /></span>
                <h2 className="font-semibold">Study this note with AI</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Get a summary, a quiz and flashcards from the file, or ask it questions. Free with an account.</p>
                <Link to="/auth" className="btn-primary mt-4">Log in to start</Link>
            </div>
        );
    }

    return (
        <div className="surface flex flex-col overflow-hidden h-full">
            <div className="flex items-center border-b border-gray-200 dark:border-white/10 px-2">
                {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        onClick={() => { setTab(id); setError(""); }}
                        className={`flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 -mb-px transition ${tab === id ? "border-indigo-600 text-gray-900 dark:text-white" : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white"}`}
                    >
                        <Icon size={15} /> {label}
                    </button>
                ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
                {error && <p role="alert" className="mb-3 text-sm rounded-md bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300 px-3 py-2">{error}</p>}

                {tab === "ask" ? <Ask materialId={material._id} /> : loading === tab ? (
                    <div className="py-16 text-center text-sm text-gray-500">
                        <Loader2 size={22} className="animate-spin mx-auto mb-3" />
                        Reading the note and writing your {active.label.toLowerCase()}…
                        <p className="mt-1 text-xs">This can take 10–20 seconds.</p>
                    </div>
                ) : data[tab] ? (
                    tab === "summary" ? (
                        <div>
                            <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:mt-4 prose-headings:mb-2 prose-p:my-2">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.summary}</ReactMarkdown>
                            </div>
                            {cached.summary && <p className="mt-3 text-xs text-green-700 dark:text-green-400">Instant: another student already generated this, so it didn't use your daily limit.</p>}
                        </div>
                    ) : tab === "quiz" ? (
                        <Quiz questions={data.quiz} onReset={() => clear("quiz")} />
                    ) : (
                        <Flashcards cards={data.flashcards} />
                    )
                ) : (
                    <div className="py-14 text-center">
                        <p className="text-sm text-gray-600 dark:text-gray-400 max-w-xs mx-auto">{active.hint}</p>
                        <button onClick={() => generate(tab)} disabled={usage?.remaining === 0} className="btn-primary mt-4">{active.cta}</button>
                        <p className="mt-3 text-xs text-gray-500">Instant and free if someone already generated it.</p>
                    </div>
                )}
            </div>
            <div className="px-4 py-2 text-[11px] text-gray-500 border-t border-gray-200 dark:border-white/10 flex items-center justify-between gap-3">
                <span>AI can make mistakes. Check facts against your syllabus.</span>
                {usage && typeof usage.remaining === "number" && (
                    <span title="Results someone already generated for this note are free." className={`shrink-0 tabular-nums ${usage.remaining === 0 ? "text-red-600" : ""}`}>{usage.remaining} AI requests left today</span>
                )}
            </div>
        </div>
    );
}
