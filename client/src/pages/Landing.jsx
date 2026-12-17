import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, ArrowRight, FileText, Sparkles, Bookmark, Link2 } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import api from "../config/api";
import { typeLabel } from "../utils/materialMeta";
dayjs.extend(relativeTime);

const FEATURES = [
    { icon: Search, title: "Find by subject, not by scrolling", text: "Filter by program, branch and semester, then narrow to a single subject or type of material." },
    { icon: FileText, title: "Papers and syllabus, not just notes", text: "Previous year question papers, syllabus and assignments are tagged separately so you can jump straight to them." },
    { icon: Sparkles, title: "AI that reads the actual file", text: "Ask questions about a note, or turn it into a summary, quiz or flashcards. Results are saved so the next student gets them instantly." },
    { icon: Link2, title: "Every note has its own link", text: "Open it in the browser without logging in, and share the link in your class group." },
];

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
            <section className="grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-14 items-center pt-10 pb-14 sm:pt-16 sm:pb-20">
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
                                placeholder="Search a subject, e.g. Operating Systems"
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
                                    <span className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                        <span className="font-medium text-gray-700 dark:text-gray-200">{m.subject || m.program + " " + m.branch}</span>
                                        <span className="tag">{typeLabel(m.type)}</span>
                                        <span>Sem {m.semester}</span>
                                    </span>
                                    <span className="mt-1 flex items-baseline justify-between gap-3">
                                        <span className="font-medium truncate">{m.title}</span>
                                        <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">{dayjs(m.createdAt).fromNow()}</span>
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

            {/* Features */}
            <section className="grid md:grid-cols-[1fr_1.6fr] gap-8 md:gap-16 py-16 sm:py-20">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-semibold">Made for exam week.</h2>
                    <p className="mt-3 text-gray-600 dark:text-gray-400 max-w-sm">
                        No ads, no paywall. The point is that the next batch doesn't start from zero.
                    </p>
                </div>
                <ul className="divide-y divide-gray-200 dark:divide-white/10 border-y border-gray-200 dark:border-white/10">
                    {FEATURES.map(({ icon: Icon, title, text }) => (
                        <li key={title} className="flex gap-4 py-5">
                            <span className="mt-0.5 grid place-items-center h-9 w-9 shrink-0 rounded-md bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200">
                                <Icon size={18} />
                            </span>
                            <span>
                                <span className="block font-medium">{title}</span>
                                <span className="block mt-1 text-sm text-gray-600 dark:text-gray-400">{text}</span>
                            </span>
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
                <div className="flex gap-2 shrink-0">
                    <Link to={loggedIn ? "/upload-material" : "/auth"} className="btn-primary">{loggedIn ? "Upload notes" : "Log in to upload"}</Link>
                    <Link to="/browse" className="btn-secondary">Browse notes</Link>
                </div>
            </section>
        </div>
    );
}
