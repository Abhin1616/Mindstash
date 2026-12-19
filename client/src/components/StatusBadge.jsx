const STYLES = {
    pending: ["bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300", "bg-amber-500"],
    accepted: ["bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300", "bg-indigo-600"],
    rejected: ["bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-300", "bg-gray-400"],
    resolved: ["bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300", "bg-slate-500"],
    banned: ["bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300", "bg-red-500"],
    active: ["bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-300", "bg-indigo-600"],
};
export default function StatusBadge({ status }) {
    const [cls, dot] = STYLES[status] || STYLES.rejected;
    return (
        <span className={`inline-flex items-center gap-1.5 text-xs font-medium capitalize px-2 py-0.5 rounded-full ${cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${dot}`} /> {status}
        </span>
    );
}
