import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Search, ArrowRight } from "lucide-react";
import api from "../config/api";
dayjs.extend(relativeTime);

const steps = [
    { n: "1", title: "Find", text: "Filter by program, branch and semester, or search for a subject by name." },
    { n: "2", title: "Study", text: "Preview a note right in the page. Log in and the AI can summarise it or turn it into a quiz." },
    { n: "3", title: "Contribute", text: "Upload a PDF or a clear photo of your notes, so the next batch doesn't start from zero." },
];

export default function Landing({ programs = [], setFilters }) {
    const navigate = useNavigate();
    const [query, setQuery] = useState("");
    const [recent, setRecent] = useState([]);

    useEffect(() => {
        api.get("/materials", { params: { sort: "recent", limit: 5 } })
            .then((res) => setRecent(res.data?.materials || []))
            .catch(() => setRecent([]));
    }, []);

    const go = (patch) => {
        setFilters((f) => ({ ...f, program: "all", branch: "all", semester: "all", search: "", ...patch }));
        navigate("/browse");
    };

    const submit = (e) => {
        e.preventDefault();
        go({ search: query.trim() });
    };

    return (
        <div className="max-w-4xl mx-auto px-4">
            {/* Hero */}
            <section className="pt-14 sm:pt-24 pb-14">
                <p className="eyebrow mb-5">Notes, question papers and syllabus, shared by students</p>
                <h1 className="text-5xl sm:text-7xl font-semibold leading-[1.02] max-w-3xl">
                    Find the notes you need <span className="hl">before the exam.</span>
                </h1>
                <p className="mt-6 text-lg text-gray-700 dark:text-gray-300 max-w-xl leading-relaxed">
                    Search by subject, or pick your program and semester. Everything here was uploaded by another student, so it's the stuff people actually studied from.
                </p>

                <form onSubmit={submit} className="mt-8 flex max-w-xl border-2 border-gray-900 dark:border-gray-100 rounded-lg bg-white dark:bg-gray-900 overflow-hidden focus-within:ring-2 focus-within:ring-indigo-600/60">
                    <label htmlFor="home-search" className="sr-only">Search notes</label>
                    <Search size={20} className="self-center ml-4 text-gray-500" />
                    <input
                        id="home-search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="e.g. Engineering Physics module 1"
                        className="flex-1 min-w-0 bg-transparent px-3 py-4 outline-none placeholder:text-gray-400"
                    />
                    <button type="submit" className="px-6 bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 font-medium hover:bg-indigo-700 dark:hover:bg-indigo-200 transition-colors">
                        Search
                    </button>
                </form>

                {programs.length > 0 && (
                    <p className="mt-5 text-sm text-gray-600 dark:text-gray-400">
                        Or browse by program:{" "}
                        {programs.map((p, i) => (
                            <React.Fragment key={p.name}>
                                {i > 0 && <span className="mx-1.5 text-gray-400">·</span>}
                                <button onClick={() => go({ program: p.name })} className="underline underline-offset-4 decoration-gray-400 hover:decoration-indigo-600 hover:text-gray-900 dark:hover:text-white">
                                    {p.name}
                                </button>
                            </React.Fragment>
                        ))}
                    </p>
                )}
            </section>

            {/* Recent uploads (real data) */}
            {recent.length > 0 && (
                <section className="py-10 border-t border-gray-300/70 dark:border-white/10">
                    <div className="flex items-baseline justify-between mb-2">
                        <h2 className="text-2xl font-semibold">Just uploaded</h2>
                        <Link to="/browse" className="text-sm inline-flex items-center gap-1 underline underline-offset-4 decoration-gray-400 hover:decoration-indigo-600">
                            See all <ArrowRight size={14} />
                        </Link>
                    </div>
                    <ul>
                        {recent.map((m) => (
                            <li key={m._id} className="border-b border-gray-200 dark:border-white/10 last:border-0">
                                <button onClick={() => go({ search: m.title })} className="w-full text-left py-4 flex items-baseline justify-between gap-4 group">
                                    <span className="min-w-0">
                                        <span className="block font-serif text-lg font-medium truncate group-hover:text-indigo-700 dark:group-hover:text-indigo-300">{m.title}</span>
                                        <span className="eyebrow">{m.program} · {m.branch} · Sem {m.semester}</span>
                                    </span>
                                    <span className="shrink-0 text-sm text-gray-500">{dayjs(m.createdAt).fromNow()}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* How it works */}
            <section className="py-14 border-t border-gray-300/70 dark:border-white/10">
                <div className="grid sm:grid-cols-3 gap-10">
                    {steps.map((s) => (
                        <div key={s.n}>
                            <div className="font-serif text-5xl text-indigo-600 dark:text-indigo-400 leading-none">{s.n}</div>
                            <h3 className="mt-3 text-xl font-semibold">{s.title}</h3>
                            <p className="mt-1.5 text-gray-700 dark:text-gray-300 leading-relaxed">{s.text}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Close */}
            <section className="py-14 border-t border-gray-300/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <p className="font-serif text-2xl sm:text-3xl font-medium max-w-md">Got notes that helped you? Pass them on.</p>
                <Link to="/auth" className="btn-primary self-start sm:self-auto px-6 py-3">Log in to upload <ArrowRight size={16} /></Link>
            </section>
        </div>
    );
}
