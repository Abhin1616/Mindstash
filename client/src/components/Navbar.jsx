import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Bell, Menu, X, Upload, GraduationCap } from "lucide-react";
import toast from "react-hot-toast";
import api from "../config/api";

export default function Navbar({ handleLogout, setLoggedIn, loggedIn, notifications, role, setRole }) {
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const location = useLocation();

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

    const isModerator = role === "moderator";
    const navLinks = [
        { to: "/browse", label: "Browse", match: (p) => p === "/browse" || (p === "/" && loggedIn) },
        { to: "/chat", label: "AI Assistant", auth: true, match: (p) => p === "/chat" || p === "/ask-ai" },
        { to: "/uploads", label: "My Uploads", auth: true, match: (p) => p === "/uploads" },
        {
            to: isModerator ? "/moderation" : "/reports",
            label: isModerator ? "Moderation" : "My Reports",
            auth: true,
            match: (p) =>
                isModerator
                    ? ["/moderation", "/user-moderation", "/report-moderation"].some((m) => p.startsWith(m))
                    : p === "/reports",
        },
        { to: "/profile", label: "Profile", auth: true, match: (p) => p === "/profile" },
        { to: "/community-guidelines", label: "Rules", match: (p) => p === "/community-guidelines" },
    ];

    const visibleLinks = navLinks.filter((l) => loggedIn || !l.auth);

    const guard = (e, auth) => {
        if (auth && !loggedIn) {
            e.preventDefault();
            toast.error("Log in first!");
            navigate("/auth", { replace: true });
            return false;
        }
        return true;
    };

    const linkClass = (active) =>
        `text-sm font-medium px-3 py-2 rounded-lg transition-colors ${active
            ? "text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/10"
            : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"
        }`;

    const bell = (
        <Link
            to="/notifications"
            title="Notifications"
            aria-label="Notifications"
            onClick={(e) => guard(e, true)}
            className="relative p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 transition"
        >
            <Bell size={20} />
            {hasUnseen && <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-zinc-900" />}
        </Link>
    );

    return (
        <header className="fixed top-0 inset-x-0 z-50 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-lg border-b border-zinc-200 dark:border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/30">
                        <GraduationCap size={18} />
                    </span>
                    <span>Mind<span className="text-indigo-600 dark:text-indigo-400">Stash</span></span>
                </Link>

                {/* Desktop */}
                <nav className="hidden mdnav:flex items-center gap-1">
                    {visibleLinks.map(({ to, label, auth, match }) => (
                        <Link
                            key={to}
                            to={loggedIn || !auth ? to : "#"}
                            onClick={(e) => guard(e, auth)}
                            className={linkClass(match(location.pathname))}
                            aria-current={match(location.pathname) ? "page" : undefined}
                        >
                            {label}
                        </Link>
                    ))}
                    <div className="w-px h-6 bg-zinc-200 dark:bg-white/10 mx-2" />
                    {bell}
                    {loggedIn ? (
                        <>
                            <Link to="/upload-material" className="btn-primary ml-2 !py-2"><Upload size={16} /> Upload</Link>
                            <button onClick={() => { handleLogout(); setLoggedIn(false); }} className="btn-secondary ml-2 !py-2">Logout</button>
                        </>
                    ) : (
                        <Link to="/auth" className="btn-primary ml-2 !py-2">Log in</Link>
                    )}
                </nav>

                {/* Mobile */}
                <div className="mdnav:hidden flex items-center gap-1">
                    {bell}
                    <button
                        className="p-2 rounded-lg text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5"
                        onClick={() => setIsOpen(!isOpen)}
                        aria-label="Toggle menu"
                        aria-expanded={isOpen}
                    >
                        {isOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </div>
            </div>

            {isOpen && (
                <div className="mdnav:hidden bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-white/10 px-4 py-3 space-y-1 animate-slide-down">
                    {visibleLinks.map(({ to, label, auth, match }) => (
                        <Link
                            key={to}
                            to={loggedIn || !auth ? to : "#"}
                            onClick={(e) => guard(e, auth)}
                            className={`block ${linkClass(match(location.pathname))}`}
                        >
                            {label}
                        </Link>
                    ))}
                    <div className="pt-2 flex gap-2">
                        {loggedIn ? (
                            <>
                                <Link to="/upload-material" className="btn-primary flex-1"><Upload size={16} /> Upload</Link>
                                <button onClick={() => { handleLogout(); setLoggedIn(false); setIsOpen(false); }} className="btn-secondary flex-1">Logout</button>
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
