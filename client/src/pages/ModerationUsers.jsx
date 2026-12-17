import React, { useEffect, useRef, useState } from "react";
import { Ban, Loader2, Search, ShieldCheck, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../config/api.js";
import BanUserModal from "./BanUserModal.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import OverflowMenu from "../components/OverflowMenu.jsx";

const initials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

const ModerationUsers = () => {
    const [users, setUsers] = useState([]);
    const [userCount, setUserCount] = useState(0);
    const [filter, setFilter] = useState("all"); // all | banned
    const [search, setSearch] = useState("");
    const [activeSearch, setActiveSearch] = useState("");
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [banModalUser, setBanModalUser] = useState(null);
    const [confirmUnban, setConfirmUnban] = useState(null);
    const busy = useRef(false);

    const load = async (pageToFetch, reset, q, f) => {
        if (busy.current) return;
        busy.current = true;
        setLoading(true);
        try {
            const { data } = await api.get("/users", {
                params: { page: pageToFetch, banned: f === "banned" ? "true" : undefined, search: q || undefined },
            });
            setUsers((prev) => (reset ? data.users : [...prev, ...data.users]));
            setUserCount(data.userCount || 0);
            setPage(pageToFetch);
            setHasMore(pageToFetch < data.totalPages);
        } catch {
            toast.error("Failed to fetch users");
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };

    useEffect(() => { load(1, true, activeSearch, filter); }, [filter, activeSearch]);

    useEffect(() => {
        const onScroll = () => {
            if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 300 && hasMore && !busy.current) {
                load(page + 1, false, activeSearch, filter);
            }
        };
        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
    }, [page, hasMore, activeSearch, filter]);

    const submitSearch = (e) => { e.preventDefault(); setActiveSearch(search.trim()); };
    const clearSearch = () => { setSearch(""); setActiveSearch(""); };

    const unban = async (user) => {
        try {
            await api.patch(`/unban-user/${user._id}`, { unban: true });
            setUsers((prev) => prev.map((u) => (u._id === user._id ? { ...u, isBanned: false } : u)));
            toast.success(`${user.name} can use MindStash again`);
        } catch {
            toast.error("Could not unban this user");
        } finally {
            setConfirmUnban(null);
        }
    };

    return (
        <div className="max-w-4xl mx-auto pt-8">
            <PageHeader
                title="Users"
                subtitle={`${userCount} ${userCount === 1 ? "account" : "accounts"}${filter === "banned" ? " banned" : ""}${activeSearch ? ` matching “${activeSearch}”` : ""}`}
            />

            <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <form onSubmit={submitSearch} className="relative flex-1">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by email" className="input !pl-9 !pr-9" />
                    {(search || activeSearch) && (
                        <button type="button" onClick={clearSearch} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 dark:hover:text-white">
                            <X size={15} />
                        </button>
                    )}
                </form>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-white/10 p-0.5 self-start">
                    {[["all", "All"], ["banned", "Banned"]].map(([v, l]) => (
                        <button key={v} onClick={() => setFilter(v)} className={`px-3.5 py-1.5 text-sm rounded-md transition ${filter === v ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}`}>{l}</button>
                    ))}
                </div>
            </div>

            {users.length === 0 && !loading ? (
                <div className="surface py-14 text-center">
                    <Users className="mx-auto text-gray-400" size={26} />
                    <p className="mt-3 font-medium">{activeSearch || filter === "banned" ? "No users match" : "No users yet"}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{filter === "banned" ? "Nobody is banned right now." : "Try a different email."}</p>
                </div>
            ) : (
                <ul className="surface divide-y divide-gray-200 dark:divide-white/10">
                    {users.map((user) => (
                        <li key={user._id} className="flex items-center gap-3 p-4">
                            <div className="h-9 w-9 shrink-0 rounded-full bg-gray-100 dark:bg-white/10 grid place-items-center text-xs font-semibold text-gray-700 dark:text-gray-200">{initials(user.name)}</div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-medium truncate">{user.name}</p>
                                    {user.isBanned && <StatusBadge status="banned" />}
                                </div>
                                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                                {user.isBanned && user.banReason && (
                                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Reason: {user.banReason}</p>
                                )}
                            </div>
                            {confirmUnban === user._id ? (
                                <div className="flex items-center gap-2 shrink-0">
                                    <button onClick={() => unban(user)} className="btn-primary !py-1.5 !text-sm">Confirm unban</button>
                                    <button onClick={() => setConfirmUnban(null)} className="btn-ghost !py-1.5 !text-sm">Cancel</button>
                                </div>
                            ) : (
                                <OverflowMenu
                                    label={`Actions for ${user.name}`}
                                    items={[
                                        user.isBanned
                                            ? { label: "Unban user", icon: ShieldCheck, onClick: () => setConfirmUnban(user._id) }
                                            : { label: "Ban user…", icon: Ban, danger: true, onClick: () => setBanModalUser({ ...user, id: user._id }) },
                                    ]}
                                />
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {loading && <div className="py-8 grid place-items-center"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>}

            {banModalUser && (
                <BanUserModal
                    user={banModalUser}
                    onClose={(info) => {
                        setBanModalUser(null);
                        if (info?.success && info.id) {
                            setUsers((prev) => prev.map((u) => (u._id === info.id ? { ...u, isBanned: true, banReason: info.reason } : u)));
                        }
                    }}
                />
            )}
        </div>
    );
};

export default ModerationUsers;
