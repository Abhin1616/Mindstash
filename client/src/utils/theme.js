import { useEffect, useState, useCallback } from "react";

const KEY = "theme";
const mq = () => window.matchMedia("(prefers-color-scheme: dark)");

const read = () => {
    try { return localStorage.getItem(KEY); } catch { return null; }
};

const apply = (dark) => document.documentElement.classList.toggle("dark", dark);

/**
 * Theme follows the device/browser until the user picks one with the toggle.
 * After that their choice is remembered.
 */
export function useTheme() {
    const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

    useEffect(() => {
        const media = mq();
        const onChange = (e) => {
            if (read()) return; // user chose explicitly, ignore system changes
            apply(e.matches);
            setDark(e.matches);
        };
        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, []);

    const toggle = useCallback(() => {
        const next = !document.documentElement.classList.contains("dark");
        apply(next);
        setDark(next);
        try { localStorage.setItem(KEY, next ? "dark" : "light"); } catch { /* storage blocked */ }
    }, []);

    return { dark, toggle };
}
