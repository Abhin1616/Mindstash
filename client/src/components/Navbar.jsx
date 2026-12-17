import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Bell, Menu, X, Upload } from "lucide-react";
import toast from "react-hot-toast";
import api from "../config/api";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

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
        { to: "/browse", label: "Browse", match: (p) => p === "/browse" || p.startsWith("/material/") },
        { to: "/chat", label: "AI Assistant", auth: true, match: (p) => p === "/chat" || p === "/ask-ai" },
        { to: "/saved", label: "Saved", auth: true, match: (p) => p === "/saved" },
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
        `text-sm font-medium px-2.5 py-1.5 rounded-md transition-colors ${active
            ? "text-gray-900 dark:text-white bg-gray-100 dark:bg-white/10"
            : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5"
        }`;

    const bell = (
        <Link
            to="/notifications"
            title="Notifications"
            aria-label="Notifications"
            onClick={(e) => guard(e, true)}
            className="relative p-2 rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition"
        >
            <Bell size={18} />
            {hasUnseen && <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-gray-950" />}
        </Link>
    );

    return (
        <header className="fixed top-0 inset-x-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-200 dark:border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
                <Link to="/" aria-label="MindStash home" className="text-gray-900 dark:text-white"><Logo className="text-[17px]" /></Link>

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
                    <div className="w-px h-5 bg-gray-200 dark:bg-white/10 mx-2" />
                    <ThemeToggle />
                    {bell}
                    {loggedIn ? (
                        <>
                            <Link to="/upload-material" className="btn-primary ml-2"><Upload size={16} /> Upload</Link>
                            <button onClick={() => { handleLogout(); setLoggedIn(false); }} className="btn-secondary ml-1">Logout</button>
                        </>
                    ) : (
                        <Link to="/auth" className="btn-primary ml-2">Log in</Link>
                    )}
                </nav>

                {/* Mobile */}
                <div className="mdnav:hidden flex items-center gap-1">
                    <ThemeToggle />
                    {bell}
                    <button
                        className="p-2 rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5"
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
