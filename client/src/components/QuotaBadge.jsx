import { useAi } from "../context/AiContext";

// The one place the daily AI allowance is worded, so every page says it the same way.
export default function QuotaBadge({ className = "" }) {
    const { usage } = useAi();
    if (!usage || typeof usage.remaining !== "number") return null;
    const label = usage.limit
        ? `${usage.remaining} of ${usage.limit} AI requests left today`
        : `${usage.remaining} AI requests left today`;
    return (
        <span
            title="Summaries, quizzes and flashcards that someone already generated for a note are free and don't count."
            className={`text-xs tabular-nums ${usage.remaining === 0 ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"} ${className}`}
        >
            {label}
        </span>
    );
}
