import { Link } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { ThumbsUp } from "lucide-react";
import { typeLabel, semesterLabel } from "../utils/materialMeta";
dayjs.extend(relativeTime);

// Compact row used for "Saved" and "More from this subject".
export default function MaterialRow({ material }) {
    const m = material;
    return (
        <Link to={`/material/${m._id}`} className="flex items-start justify-between gap-4 py-3.5 border-b border-gray-200 dark:border-white/10 last:border-0 group">
            <span className="min-w-0">
                <span className="block font-medium leading-snug group-hover:text-indigo-700 dark:group-hover:text-indigo-300 break-words">{m.title}</span>
                <span className="block text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    {[m.subject, typeLabel(m.type), semesterLabel(m.semester)].filter(Boolean).join(" · ")}
                </span>
            </span>
            <span className="shrink-0 text-sm text-gray-500 dark:text-gray-400 flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><ThumbsUp size={13} />{m.upvotes?.length || 0}</span>
                <span className="hidden sm:inline">{dayjs(m.createdAt).fromNow()}</span>
            </span>
        </Link>
    );
}
