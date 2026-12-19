import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, ArrowRight, FileText, ListChecks, Layers, MessageSquare, Upload, Github, ShieldCheck, Gauge, Lock, Users } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import api from "../config/api";
import { typeLabel, semesterLabel } from "../utils/materialMeta";
dayjs.extend(relativeTime);


export default function Landing({ setFilters, loggedIn }) {
    const navigate = useNavigate();
    const [query, setQuery] = useState("");
    const [recent, setRecent] = useState(null);
    const [subjects, setSubjects] = useState([]);
    const [stats, setStats] = useState(null);

    useEffect(() => {
        document.title = "MindStash – Notes, papers and syllabus shared by students";
        api.get("/materials?program=all&branch=all&semester=all&sort=recent&page=1")
            .then((r) => setRecent((r.data.materials || []).slice(0, 5)))
            .catch(() => setRecent([]));
        api.get("/subjects").then((r) => setSubjects((r.data.subjects || []).slice(0, 6))).catch(() => { });
        api.get("/stats").then((r) => setStats(r.data)).catch(() => { });
    }, []);

    const go = (patch) => {
        setFilters((f) => ({ ...f, program: "all", branch: "all", semester: "all", type: "", subject: "", search: "", ...patch }));
        navigate("/browse");
    };

    const onSubmit = (e) => {
        e.preventDefault();
        go({ search: query.trim() });
    };

    const numbers = [
        { label: "Notes and papers", value: stats?.notes },
        { label: "Subjects covered", value: stats?.subjects },
        { label: "Student contributors", value: stats?.contributors },
    ];

    return (
        <div className="max-w-6xl mx-auto">
            {/* Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-14 items-center pt-10 pb-14 sm:pt-16 sm:pb-20">
                <div>
                    <p className="inline-flex items-center gap-2 text-xs font-medium text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/10 rounded-full pl-2 pr-3 py-1 bg-white dark:bg-gray-900">
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" /> Free, and built by students
                    </p>
                    <h1 className="mt-5 text-4xl sm:text-5xl font-semibold leading-[1.08] tracking-tight">
                        Every note, paper and syllabus for your semester.
                    </h1>
                    <p className="mt-5 text-lg text-gray-600 dark:text-gray-400 max-w-xl">
                        Search by subject, filter by branch and semester, and open what you need. Everything here was uploaded by another student.
                    </p>

                    <form onSubmit={onSubmit} className="mt-7 flex gap-2 max-w-xl">
                        <div className="relative flex-1">
                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search subject or topic"
                                aria-label="Search notes"
                                className="input !py-2.5 !pl-10 !text-base"
                            />
                        </div>
                        <button className="btn-primary !px-5">Search</button>
                    </form>

                    {subjects.length > 0 && (
                        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                            <span className="text-gray-500 dark:text-gray-400">Popular:</span>
                            {subjects.map((s) => (
                                <button key={s.name} onClick={() => go({ subject: s.name })} className="tag !px-2 !py-1 hover:bg-gray-200 dark:hover:bg-white/20 transition">
                                    {s.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Live product preview */}
                <div className="surface overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-white/10">
                        <span className="text-sm font-medium">Latest uploads</span>
                        <Link to="/browse" className="text-sm text-indigo-700 dark:text-indigo-300 hover:underline inline-flex items-center gap-1">
                            Browse all <ArrowRight size={14} />
                        </Link>
                    </div>
                    <ul>
                        {recent === null && [0, 1, 2, 3].map((i) => (
                            <li key={i} className="px-4 py-3.5 border-b border-gray-100 dark:border-white/5 last:border-0">
                                <div className="skeleton h-3 w-1/3 mb-2" />
                                <div className="skeleton h-4 w-3/4" />
                            </li>
                        ))}
                        {recent?.length === 0 && (
                            <li className="px-4 py-10 text-center text-sm text-gray-500">No uploads yet. Be the first.</li>
                        )}
                        {recent?.map((m) => (
                            <li key={m._id} className="border-b border-gray-100 dark:border-white/5 last:border-0">
                                <Link to={`/material/${m._id}`} className="block px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-white/5 transition">
                                    <span className="flex items-baseline justify-between gap-3">
                                        <span className="font-medium truncate min-w-0">{m.title}</span>
                                        <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">{dayjs(m.createdAt).fromNow()}</span>
                                    </span>
                                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                        <span className="font-medium text-gray-700 dark:text-gray-200 truncate max-w-full">{m.subject || m.program + " " + m.branch}</span>
                                        <span className="tag">{typeLabel(m.type)}</span>
                                        <span className="whitespace-nowrap">{semesterLabel(m.semester)}</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* Numbers */}
            <section className="grid grid-cols-3 border-y border-gray-200 dark:border-white/10 divide-x divide-gray-200 dark:divide-white/10">
                {numbers.map((n) => (
                    <div key={n.label} className="py-6 px-3 sm:px-8 first:pl-0">
                        <div className="font-mono text-2xl sm:text-4xl font-medium tabular-nums">
                            {n.value === undefined ? <span className="skeleton inline-block h-8 w-14 align-middle" /> : n.value}
                        </div>
                        <div className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">{n.label}</div>
                    </div>
                ))}
            </section>

            {/* Study mode showcase */}
            <section className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-16 items-center py-16 sm:py-20">
                <div>
                    <p className="eyebrow">Study mode</p>
                    <h2 className="mt-2 text-2xl sm:text-3xl font-semibold">Read the note. Study it in the same window.</h2>
                    <p className="mt-3 text-gray-600 dark:text-gray-400 max-w-md">
                        Every note opens next to an AI panel that works from the actual file, not from guesses.
                    </p>
                    <ul className="mt-6 space-y-4">
                        {[
                            [FileText, "Summary", "Overview, key topics, definitions and likely exam questions."],
                            [ListChecks, "Quiz", "Multiple-choice questions with instant feedback and a score."],
                            [Layers, "Flashcards", "Flip cards you can shuffle through before the exam."],
                            [MessageSquare, "Ask", "Ask a question about the note and get an answer from it."],
                        ].map(([Icon, title, text]) => (
                            <li key={title} className="flex gap-3">
                                <span className="mt-0.5 grid place-items-center h-8 w-8 shrink-0 rounded-md bg-gray-100 dark:bg-white/10"><Icon size={16} /></span>
                                <span><span className="font-medium">{title}</span><span className="block text-sm text-gray-600 dark:text-gray-400">{text}</span></span>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-5 text-sm text-gray-500 dark:text-gray-400">Results are saved per note, so the next student gets them instantly.</p>
                </div>

                {/* Wireframe of the split view */}
                <div aria-hidden className="surface p-3 sm:p-4">
                    <div className="grid grid-cols-[1.25fr_1fr] gap-3">
                        <div className="rounded-md bg-gray-100 dark:bg-white/5 p-4 space-y-2.5">
                            <div className="h-3 w-2/5 rounded bg-gray-300 dark:bg-white/20" />
                            {[90, 100, 84, 96, 70, 100, 88, 60].map((w, i) => (
                                <div key={i} className="h-2 rounded bg-gray-200 dark:bg-white/10" style={{ width: `${w}%` }} />
                            ))}
                            <div className="h-16 rounded bg-gray-200/70 dark:bg-white/10 mt-3" />
                            {[100, 78, 92].map((w, i) => (
                                <div key={i} className="h-2 rounded bg-gray-200 dark:bg-white/10" style={{ width: `${w}%` }} />
                            ))}
                        </div>
                        <div className="rounded-md border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-950 overflow-hidden">
                            <div className="flex gap-3 px-3 pt-3 border-b border-gray-200 dark:border-white/10 text-[11px] font-medium text-gray-400">
                                <span>Summary</span><span className="text-gray-900 dark:text-white border-b-2 border-indigo-600 pb-2 -mb-px">Quiz</span><span>Cards</span>
                            </div>
                            <div className="p-3 space-y-2.5">
                                <div className="flex justify-between text-[10px] text-gray-400"><span>Question 3 of 8</span><span>Score 2</span></div>
                                <div className="h-1 rounded bg-gray-200 dark:bg-white/10"><div className="h-full w-1/3 rounded bg-indigo-600" /></div>
                                <div className="space-y-1.5 pt-1"><div className="h-2.5 w-full rounded bg-gray-300 dark:bg-white/20" /><div className="h-2.5 w-2/3 rounded bg-gray-300 dark:bg-white/20" /></div>
                                {[0, 1, 2, 3].map((i) => (
                                    <div key={i} className={`flex items-center gap-2 rounded border px-2 py-2 ${i === 1 ? "border-green-500 bg-green-50 dark:bg-green-500/10" : "border-gray-200 dark:border-white/10"}`}>
                                        <span className="h-2 w-2 rounded-full bg-gray-300 dark:bg-white/20" />
                                        <span className="h-2 rounded bg-gray-200 dark:bg-white/15" style={{ width: `${[70, 55, 80, 62][i]}%` }} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Two audiences */}
            <section className="grid md:grid-cols-2 border-y border-gray-200 dark:border-white/10 md:divide-x divide-gray-200 dark:divide-white/10">
                <div className="py-10 md:pr-12">
                    <p className="eyebrow">If you're studying</p>
                    <ol className="mt-4 space-y-4">
                        {["Pick your program, branch and semester.", "Filter down to a subject, or search by topic.", "Open the note, study it with AI, and save it for later."].map((t, i) => (
                            <li key={t} className="flex gap-3"><span className="font-mono text-sm text-gray-400 pt-0.5">0{i + 1}</span><span>{t}</span></li>
                        ))}
                    </ol>
                </div>
                <div className="py-10 md:pl-12 border-t md:border-t-0 border-gray-200 dark:border-white/10">
                    <p className="eyebrow">If you have notes</p>
                    <ol className="mt-4 space-y-4">
                        {["Log in with Google or email.", "Upload a PDF or a clear photo, and tag the subject and type.", "Students find it, and your upvotes show it helped."].map((t, i) => (
                            <li key={t} className="flex gap-3"><span className="font-mono text-sm text-gray-400 pt-0.5">0{i + 1}</span><span>{t}</span></li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* About the project */}
            <section className="py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-10 lg:gap-16">
                <div>
                    <p className="eyebrow">About the project</p>
                    <h2 className="mt-2 text-2xl sm:text-3xl font-semibold">A full-stack project, built to be used.</h2>
                    <p className="mt-3 text-gray-600 dark:text-gray-400 max-w-md">
                        MindStash is a student-run study material platform: authentication, file uploads, moderation, and an AI study assistant with cost controls.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                        {["React", "Vite", "Tailwind CSS", "Node.js", "Express", "MongoDB", "Cloudinary", "Gemini API"].map((t) => <span key={t} className="tag !px-2 !py-1 !text-sm">{t}</span>)}
                    </div>
                    <a href="https://github.com/Abhin1616/Mindstash" target="_blank" rel="noreferrer" className="btn-secondary mt-6"><Github size={16} /> View source on GitHub</a>
                </div>
                <ul className="divide-y divide-gray-200 dark:divide-white/10 border-y border-gray-200 dark:border-white/10 self-start">
                    {[
                        [Lock, "Secure sessions", "JWT in httpOnly cookies, Google OAuth, hashed passwords, validated input."],
                        [Gauge, "Abuse and cost controls", "Rate limits on login and AI calls, a daily AI quota per user, and a shared cache so repeat requests cost nothing."],
                        [ShieldCheck, "Moderation built in", "Reports, rule-based removals, notifications to uploaders, and user bans, all behind role checks."],
                        [Users, "Community signals", "Upvotes, saved notes and public links to every note."],
                    ].map(([Icon, title, text]) => (
                        <li key={title} className="flex gap-4 py-4">
                            <span className="mt-0.5 grid place-items-center h-8 w-8 shrink-0 rounded-md bg-gray-100 dark:bg-white/10"><Icon size={16} /></span>
                            <span><span className="block font-medium">{title}</span><span className="block mt-0.5 text-sm text-gray-600 dark:text-gray-400">{text}</span></span>
                        </li>
                    ))}
                </ul>
            </section>

            {/* CTA */}
            <section className="mb-6 rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 px-6 py-8 sm:px-10 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div>
                    <h2 className="text-xl sm:text-2xl font-semibold">Got notes that helped you?</h2>
                    <p className="mt-1 text-gray-600 dark:text-gray-400">Upload them in under a minute and help the next batch.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 shrink-0 [&>a]:justify-center">
                    <Link to={loggedIn ? "/upload-material" : "/auth"} className="btn-primary"><Upload size={16} /> {loggedIn ? "Upload notes" : "Log in to upload"}</Link>
                    <Link to="/browse" className="btn-secondary">Browse notes</Link>
                </div>
            </section>
        </div>
    );
}
