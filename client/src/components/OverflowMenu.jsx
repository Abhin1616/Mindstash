import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

// A quiet "..." menu. Destructive items stay neutral until hovered so nothing looks alarming at rest.
export default function OverflowMenu({ items, label = "More actions", align = "right", className = "" }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const visible = items.filter(Boolean);

    useEffect(() => {
        if (!open) return;
        const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
    }, [open]);

    if (visible.length === 0) return null;

    return (
        <div className={`relative ${className}`} ref={ref}>
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={label}
                title={label}
                className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition"
            >
                <MoreHorizontal size={18} />
            </button>
            {open && (
                <div role="menu" className={`absolute z-30 mt-1 w-52 surface !shadow-lg p-1 ${align === "right" ? "right-0" : "left-0"}`}>
                    {visible.map(({ label: text, icon: Icon, onClick, danger, divider }, i) => (
                        <div key={i}>
                            {divider && <div className="my-1 border-t border-gray-200 dark:border-white/10" />}
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => { setOpen(false); onClick(); }}
                                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-sm text-left text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 ${danger ? "hover:!text-red-600 dark:hover:!text-red-400" : ""}`}
                            >
                                {Icon && <Icon size={15} className="text-gray-500" />} {text}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
