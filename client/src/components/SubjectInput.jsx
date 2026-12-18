import { useEffect, useId, useMemo, useRef, useState } from "react";

const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");

// Free-text subject field that suggests subjects people have already used.
// Suggestions keep spelling consistent ("DBMS" vs "dbms") without limiting what you can type,
// because electives differ from college to college.
export default function SubjectInput({ id, value, onChange, options = [], placeholder, maxLength = 80, invalid = false }) {
    const listId = useId();
    const wrapRef = useRef(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);

    const query = norm(value);
    const matches = useMemo(
        () => options.filter((o) => !query || norm(o.name).includes(query)).slice(0, 8),
        [options, query]
    );
    const exact = options.some((o) => norm(o.name) === query);
    const showNew = query.length >= 2 && !exact;
    const visible = open && (matches.length > 0 || showNew);

    useEffect(() => {
        if (!open) return;
        const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, [open]);

    const choose = (name) => { onChange(name); setOpen(false); setActive(-1); };

    const onKeyDown = (e) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(i + 1, matches.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
        } else if (e.key === "Enter" && visible && active >= 0 && matches[active]) {
            e.preventDefault();
            choose(matches[active].name);
        } else if (e.key === "Escape" && open) {
            e.preventDefault(); // tells a surrounding dialog that this Escape was already used
            setOpen(false);
        } else if (e.key === "Tab") {
            setOpen(false);
        }
    };

    return (
        <div className="relative" ref={wrapRef}>
            <input
                id={id}
                type="text"
                role="combobox"
                aria-expanded={visible}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
                aria-invalid={invalid || undefined}
                autoComplete="off"
                className="input"
                value={value}
                maxLength={maxLength}
                placeholder={placeholder}
                onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
            />
            {visible && (
                <ul id={listId} role="listbox" className="absolute z-30 mt-1 w-full surface !shadow-lg max-h-64 overflow-y-auto p-1">
                    {matches.map((o, i) => (
                        <li
                            key={o.name}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === active}
                            onMouseDown={(e) => { e.preventDefault(); choose(o.name); }}
                            onMouseEnter={() => setActive(i)}
                            className={`flex items-center justify-between gap-3 px-2.5 py-2 rounded text-sm cursor-pointer ${i === active ? "bg-gray-100 dark:bg-white/10" : ""}`}
                        >
                            <span className="truncate">{o.name}</span>
                            <span className="text-xs text-gray-400 tabular-nums shrink-0">{o.count} {o.count === 1 ? "note" : "notes"}</span>
                        </li>
                    ))}
                    {showNew && (
                        <li className="px-2.5 py-2 text-xs text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-white/10 mt-1">
                            {matches.length ? "None of these? " : ""}Press Tab to use “{value.trim()}” as a new subject.
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
}
