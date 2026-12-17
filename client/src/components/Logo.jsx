import { Layers } from "lucide-react";

export default function Logo({ className = "" }) {
    return (
        <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
            <span className="grid place-items-center h-7 w-7 rounded-md bg-indigo-600 text-white">
                <Layers size={16} strokeWidth={2.25} />
            </span>
            <span>MindStash</span>
        </span>
    );
}
