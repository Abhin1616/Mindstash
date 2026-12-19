import { useEffect, useState } from "react";
import api from "../config/api";
import { MATERIAL_TYPES, semesterLabel } from "../utils/materialMeta";

const selectCls = "input";

// One row in a vertical list: highlighted when selected, count on the right.
const row = (active) =>
    `w-full flex items-center justify-between gap-2 text-left px-2.5 py-1.5 rounded-md text-sm transition-colors ${active
        ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900 font-medium"
        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
    }`;
const heading = "text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 px-0.5";

export default function MaterialFilters({ filters, setFilters, programs = [] }) {
    const [subjects, setSubjects] = useState([]);
    const [showAllSubjects, setShowAllSubjects] = useState(false);

    const branches = programs.find((p) => p.name === filters.program)?.branches || [];
    const semesterCount = branches.find((b) => b.name === filters.branch)?.semesters || 0;

    const allPrograms = filters.program === "all";
    const PREVIEW = 10;

    // Subjects with at least two notes, scoped to the chosen course. With no course chosen we only
    // show the most popular few, because every college names subjects differently.
    useEffect(() => {
        const params = {};
        if (allPrograms) params.limit = 8;
        if (filters.program !== "all") params.program = filters.program;
        if (filters.branch !== "all") params.branch = filters.branch;
        if (filters.semester !== "all") params.semester = filters.semester;
        let cancelled = false;
        api.get("/subjects", { params })
            .then((res) => !cancelled && setSubjects(res.data?.subjects || []))
            .catch(() => !cancelled && setSubjects([]));
        return () => { cancelled = true; };
    }, [filters.program, filters.branch, filters.semester, allPrograms]);

    const set = (patch) => setFilters((f) => ({ ...f, subject: "", ...patch }));
    const visibleSubjects = showAllSubjects || allPrograms ? subjects : subjects.slice(0, PREVIEW);

    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <p className={heading}>Your course</p>
                <select className={selectCls} aria-label="Program" value={filters.program} onChange={(e) => set({ program: e.target.value, branch: "all", semester: "all" })}>
                    <option value="all">All programs</option>
                    {programs.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                </select>
                <select className={selectCls} aria-label="Branch" value={filters.branch} disabled={filters.program === "all"} onChange={(e) => set({ branch: e.target.value, semester: "all" })}>
                    <option value="all">All branches</option>
                    {branches.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
                </select>
                <select className={selectCls} aria-label="Semester" value={filters.semester} disabled={filters.branch === "all"} onChange={(e) => set({ semester: e.target.value })}>
                    <option value="all">All semesters</option>
                    {Array.from({ length: semesterCount }, (_, i) => (
                        <option key={i + 1} value={String(i + 1)}>{semesterLabel(i + 1)}</option>
                    ))}
                </select>
            </div>

            <div role="group" aria-label="Material type">
                <p className={heading}>Type</p>
                <div className="space-y-0.5">
                    <button type="button" className={row(!filters.type)} onClick={() => setFilters((f) => ({ ...f, type: "" }))}>All types</button>
                    {MATERIAL_TYPES.map((t) => (
                        <button
                            type="button"
                            key={t.value}
                            className={row(filters.type === t.value)}
                            aria-pressed={filters.type === t.value}
                            onClick={() => setFilters((f) => ({ ...f, type: f.type === t.value ? "" : t.value }))}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {(subjects.length > 0 || filters.subject) && (
                <div>
                    <p className={heading}>{allPrograms ? "Popular subjects" : "Subjects"}</p>
                    <div className="space-y-0.5">
                        {filters.subject && !visibleSubjects.some((s) => s.name.toLowerCase() === filters.subject.toLowerCase()) && (
                            <button type="button" className={row(true)} aria-pressed onClick={() => setFilters((f) => ({ ...f, subject: "" }))}>
                                <span className="truncate min-w-0">{filters.subject}</span>
                                <span className="text-xs opacity-70">Clear</span>
                            </button>
                        )}
                        {visibleSubjects.map((s) => {
                            const active = filters.subject?.toLowerCase() === s.name.toLowerCase();
                            return (
                                <button
                                    type="button"
                                    key={s.name}
                                    className={row(active)}
                                    aria-pressed={active}
                                    onClick={() => setFilters((f) => ({ ...f, subject: active ? "" : s.name }))}
                                >
                                    <span className="truncate min-w-0" title={s.name}>{s.name}</span>
                                    <span className={`text-xs tabular-nums ${active ? "opacity-70" : "text-gray-400"}`}>{s.count}</span>
                                </button>
                            );
                        })}
                        {!allPrograms && subjects.length > PREVIEW && (
                            <button type="button" onClick={() => setShowAllSubjects((v) => !v)} className="px-2.5 py-1 text-sm text-indigo-700 dark:text-indigo-300 hover:underline">
                                {showAllSubjects ? "Show fewer" : `Show ${subjects.length - PREVIEW} more`}
                            </button>
                        )}
                        {allPrograms && (
                            <p className="px-2.5 pt-1.5 text-xs text-gray-500 dark:text-gray-400">Choose your program to see every subject for your course.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
