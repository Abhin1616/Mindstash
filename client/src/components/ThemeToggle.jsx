import { Sun, Moon } from "lucide-react";
import { useTheme } from "../utils/theme";

export default function ThemeToggle({ className = "" }) {
    const { dark, toggle } = useTheme();
    return (
        <button
            type="button"
            onClick={toggle}
            title={dark ? "Switch to light theme" : "Switch to dark theme"}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            className={`p-2 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition ${className}`}
        >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
    );
}
