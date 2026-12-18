import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Bell, Menu, X, Upload, User, FileText, Bookmark, Flag, BookOpen, LogOut, ChevronDown } from "lucide-react";
import api from "../config/api";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function Navbar({ handleLogout, setLoggedIn, loggedIn, notifications, role, setRole }) {
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);
    const [me, setMe] = useState(null);
    const menuRef = useRef(null);

    const hasUnseen = notifications?.some((n) => !n.seen);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const res = await api.get("/verify-token", { withCredentials: true });
                if (res.status === 200 && res.data?.user) {
                    setLoggedIn(true);
                    setRole(res.data?.user.role);
                } else {
                    setLoggedIn(false);
                }
            } catch {
                setLoggedIn(false);
            }
        };
        checkAuth();
    }, []);

    useEffect(() => setIsOpen(false), [location.pathname]);

    useEffect(() => {
        if (!loggedIn) { setMe(null); return; }
        api.get("/profile", { withCredentials: true })
            .then((r) => setMe({ name: r.data?.name || "", email: r.data?.email || "" }))
            .catch(() => setMe({ name: "", email: "" }));
    }, [loggedIn]);

    useEffect(() => {
        if (!menuOpen) return;
        const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
        const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
    }, [menuOpen]);

    useEffect(() => setMenuOpen(false), [location.pathname]);

    const isModerator = role === "moderator";
    const initials = (me?.name || "").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "U";

    // Main bar: only the things you use all the time.
    const barLinks = [
        { to: "/browse", label: "Browse", match: (p) => p === "/browse" || p.startsWith("/material/") || (loggedIn && p === "/") },
        ...(loggedIn ? [{ to: "/chat", label: "AI Assistant", match: (p) => p === "/chat" || p === "/ask-ai" }] : []),
        ...(isModerator ? [{ to: "/moderation", label: "Moderation", match: (p) => ["/moderation", "/user-moderation", "/report-moderation"].some((m) => p.startsWith(m)) }] : []),
        // Logged-in students land on Browse, so the project page gets its own link.
        { to: "/about", label: "About", match: (p) => p === "/about" || (!loggedIn && p === "/") },
        ...(!loggedIn ? [{ to: "/community-guidelines", label: "Rules", match: (p) => p === "/community-guidelines" }] : []),
    ];

    // Everything else lives in the account menu.
    const menuLinks = [
        { to: "/profile", label: "Profile", icon: User },
        { to: "/uploads", label: "My uploads", icon: FileText },
        { to: "/saved", label: "Saved notes", icon: Bookmark },
        ...(!isModerator ? [{ to: "/reports", label: "My reports", icon: Flag }] : []),
        { to: "/community-guidelines", label: "Community guidelines", icon: BookOpen },
    ];

    const linkClass = (active) =>
        `text-sm font-medium px-2.5 py-1.5 rounded-md transition-colors ${active
            ? "text-gray-900 dark:text-white bg-gray-100 dark:bg-white/10"
            : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5"
        }`;

    const logout = () => { handleLogout(); setLoggedIn(false); setIsOpen(false); setMenuOpen(false); };

    const bell = !loggedIn ? null : (
        <Link
            to="/notifications"
            title="Notifications"
            aria-label="Notifications"
            className="relative p-2 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition"
        >
            <Bell size={18} />
            {hasUnseen && <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-gray-950" />}
        </Link>
    );

    const avatarMenu = !loggedIn ? null : (
        <div className="relative" ref={menuRef}>
            <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Account menu"
                className="flex items-center gap-1 rounded-full pl-0.5 pr-1.5 py-0.5 hover:bg-gray-100 dark:hover:bg-white/10 transition"
            >
                <span className="grid place-items-center h-8 w-8 rounded-full bg-indigo-600 text-white text-xs font-semibold">{initials}</span>
                <ChevronDown size={14} className={`text-gray-500 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
            </button>
            {menuOpen && (
                <div role="menu" className="absolute right-0 mt-2 w-60 surface !shadow-lg overflow-hidden animate-slide-down">
                    <div className="px-3.5 py-3 border-b border-gray-200 dark:border-white/10">
                        <p className="text-sm font-medium truncate">{me?.name || "Your account"}</p>
                        {me?.email && <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{me.email}</p>}
                    </div>
                    <div className="p-1.5">
                        {menuLinks.map(({ to, label, icon: Icon }) => (
                            <Link key={to} to={to} role="menuitem" className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10">
                                <Icon size={16} className="text-gray-500" /> {label}
                            </Link>
                        ))}
                    </div>
                    <div className="p-1.5 border-t border-gray-200 dark:border-white/10">
                        <button type="button" role="menuitem" onClick={logout} className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10">
                            <LogOut size={16} className="text-gray-500" /> Log out
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <header className="fixed top-0 inset-x-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-200 dark:border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
                <div className="flex items-center gap-6">
                    <Link to="/" aria-label="MindStash home" className="text-gray-900 dark:text-white"><Logo className="text-[17px]" /></Link>
                    <nav className="hidden mdnav:flex items-center gap-1">
                        {barLinks.map(({ to, label, match }) => (
                            <Link key={to} to={to} className={linkClass(match(location.pathname))} aria-current={match(location.pathname) ? "page" : undefined}>
                                {label}
                            </Link>
                        ))}
                    </nav>
                </div>

                {/* Desktop right side */}
                <div className="hidden mdnav:flex items-center gap-1">
                    <ThemeToggle />
                    {bell}
                    {loggedIn ? (
                        <>
                            <Link to="/upload-material" className="btn-primary mx-2"><Upload size={16} /> Upload</Link>
                            {avatarMenu}
                        </>
                    ) : (
                        <Link to="/auth" className="btn-primary ml-2">Log in</Link>
                    )}
                </div>

                {/* Mobile */}
                <div className="mdnav:hidden flex items-center gap-1">
                    <ThemeToggle />
                    {bell}
                    <button
                        type="button"
                        className="p-2 rounded-md text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10"
                        onClick={() => setIsOpen(!isOpen)}
                        aria-label="Toggle menu"
                        aria-expanded={isOpen}
                    >
                        {isOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </div>
            </div>

            {isOpen && (
                <div className="mdnav:hidden bg-white dark:bg-gray-950 border-t border-gray-200 dark:border-white/10 px-4 py-3 space-y-1 animate-slide-down">
                    {barLinks.map(({ to, label, match }) => (
                        <Link key={to} to={to} className={`block ${linkClass(match(location.pathname))}`}>{label}</Link>
                    ))}
                    {loggedIn && menuLinks.map(({ to, label }) => (
                        <Link key={to} to={to} className={`block ${linkClass(location.pathname === to)}`}>{label}</Link>
                    ))}
                    <div className="pt-2 flex gap-2">
                        {loggedIn ? (
                            <>
                                <Link to="/upload-material" className="btn-primary flex-1"><Upload size={16} /> Upload</Link>
                                <button type="button" onClick={logout} className="btn-secondary flex-1">Log out</button>
                            </>
                        ) : (
                            <Link to="/auth" className="btn-primary flex-1">Log in</Link>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
