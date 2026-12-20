import React, { useEffect, useState, useRef } from 'react';
import MaterialCard from '../components/MaterialCard.jsx';
import MaterialFilters from '../components/MaterialFilters.jsx';
import MaterialPreviewModal from '../components/MaterialPreviewModal.jsx';
import ReportMaterial from './ReportMaterial.jsx';
import ModeratorRemoveModal from '../components/ModeratorRemoveModal.jsx';
import api from '../config/api.js';
import BanUserModal from './BanUserModal.jsx';
import { IoCloseCircleOutline } from 'react-icons/io5';
import { Search, SearchX, CloudOff, SlidersHorizontal } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from '../utils/toast';

const Dashboard = ({ programs, filters, setFilters, toggleSort, sortByRecent, currentUserId, role }) => {
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [materialList, setMaterialList] = useState([]);
    const [previewMaterial, setPreviewMaterial] = useState(null);
    const [reportingMaterialId, setReportingMaterialId] = useState(null);
    const [modRemoveMaterialId, setModRemoveMaterialId] = useState(null);
    const observerRef = useRef();
    const lastMaterialRef = useRef();
    const seenIdsRef = useRef(new Set());
    const activeQueryRef = useRef('');
    const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [banUser, setBanUser] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [totalCount, setTotalCount] = useState(null);
    const [savedIds, setSavedIds] = useState(new Set());
    const navigate = useNavigate();
    const [retryTick, setRetryTick] = useState(0);

    // Optimistic: flip the vote on screen straight away, flip it back if the request fails.
    const handleUpvote = async (materialId) => {
        const flip = (list) => list.map(material =>
            material._id === materialId
                ? {
                    ...material,
                    upvotes: material.upvotes.includes(currentUserId)
                        ? material.upvotes.filter(id => id !== currentUserId)
                        : [...material.upvotes, currentUserId],
                }
                : material
        );
        setMaterialList(flip);
        try {
            await api.post(`/materials/${materialId}/upvote`, {}, { withCredentials: true });
        } catch (err) {
            console.error('Upvote error:', err);
            setMaterialList(flip);
            toast.error("Couldn't update your upvote. Try again.");
        }
    };

    useEffect(() => {
        if (!currentUserId) { setSavedIds(new Set()); return; }
        api.get('/saved/ids', { withCredentials: true })
            .then(res => setSavedIds(new Set(res.data.ids)))
            .catch(() => { });
    }, [currentUserId]);

    const handleToggleSave = async (id) => {
        if (!currentUserId) {
            navigate('/auth', { state: { notice: 'Log in to save notes to your account.' } });
            return;
        }
        try {
            const res = await api.post(`/materials/${id}/save`, {}, { withCredentials: true });
            setSavedIds(prev => {
                const next = new Set(prev);
                res.data.saved ? next.add(id) : next.delete(id);
                return next;
            });
            toast.success(res.data.saved ? 'Saved to your notes' : 'Removed from your saved notes');
        } catch {
            toast.error('Could not update your saved notes');
        }
    };

    const clearFilters = () => setFilters({ program: 'all', branch: 'all', semester: 'all', search: '', type: '', subject: '' });
    const filtersActive = filters.program !== 'all' || filters.search || filters.type || filters.subject;

    const handleSearchChange = (e) => {
        setFilters(prev => ({ ...prev, search: e.target.value }));
    };

    const handleClearSearch = () => {
        setFilters(prev => ({ ...prev, search: "" }));
    };

    useEffect(() => {
        setPage(1);
        setMaterialList([]);
        setHasMore(true);
        seenIdsRef.current.clear();
        lastMaterialRef.current = null;
    }, [filters, sortByRecent]);

    const onDelete = async (id) => {
        try {
            setDeletingId(id);
            const res = await api.delete(`/materials/${id}`, {
                withCredentials: true,
            });

            if (res.status === 200) {
                setMaterialList(prev => prev.filter(material => material._id !== id));
                seenIdsRef.current.delete(id);
            }
            toast.success("Note deleted");
        } catch (error) {
            console.error("Delete error:", error.response?.data || error);
            toast.error(error.response?.data?.error || "Could not delete this note. Please try again.");
        } finally {
            setDeletingId(null);
        }
    };

    useEffect(() => {
        let query = `program=${filters.program}&branch=${filters.branch}&semester=${filters.semester}&sort=${sortByRecent ? 'recent' : 'top'}&page=${page}`;
        if (filters.search.trim()) {
            query += `&search=${encodeURIComponent(filters.search.trim())}`;
        }
        if (filters.type) query += `&type=${encodeURIComponent(filters.type)}`;
        if (filters.subject) query += `&subject=${encodeURIComponent(filters.subject)}`;
        activeQueryRef.current = query;

        const fetchMaterials = async () => {
            setLoading(true);
            setLoadError(false);
            try {
                const res = await api.get(`/materials?${query}`);
                if (activeQueryRef.current !== query) return;

                if (typeof res.data.totalCount === 'number') setTotalCount(res.data.totalCount);
                const newMaterials = res.data.materials.filter(m => !seenIdsRef.current.has(m._id));
                newMaterials.forEach(m => seenIdsRef.current.add(m._id));

                if (newMaterials.length === 0) {
                    setHasMore(false);
                }

                setMaterialList(prev => [...prev, ...newMaterials]);
            } catch (err) {
                console.error(err);
                if (activeQueryRef.current === query) setLoadError(true);
            } finally {
                if (activeQueryRef.current === query) setLoading(false);
            }
        };

        fetchMaterials();
    }, [page, filters, sortByRecent, retryTick]);

    useEffect(() => {
        if (loading || !hasMore || !lastMaterialRef.current) return;

        let turnTimer;
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting) {
                    turnTimer = setTimeout(() => {
                        setPage(prev => prev + 1);
                    }, 250);
                }
            },
            { threshold: 1 }
        );

        observer.observe(lastMaterialRef.current);
        return () => { observer.disconnect(); clearTimeout(turnTimer); };
    }, [loading, hasMore, materialList]);

    return (
        <div className="max-w-6xl mx-auto pt-6 grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] gap-6 lg:gap-10 items-start">
            <aside className="min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1 lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden">
                <details className="lg:hidden surface" >
                    <summary className="px-4 py-2.5 text-sm font-medium cursor-pointer flex items-center gap-2"><SlidersHorizontal size={16} /> Filters{filtersActive ? ' (on)' : ''}</summary>
                    <div className="p-4 pt-1"><MaterialFilters filters={filters} setFilters={setFilters} programs={programs} /></div>
                </details>
                <div className="hidden lg:block"><MaterialFilters filters={filters} setFilters={setFilters} programs={programs} /></div>
            </aside>

            <div className="min-w-0 space-y-4">
            <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                <input
                    type="search"
                    placeholder="Search subject, code or title"
                    aria-label="Search materials"
                    value={filters.search}
                    onChange={handleSearchChange}
                    className="w-full py-3 pl-11 pr-10 text-base rounded-lg border border-gray-300 dark:border-white/10 bg-white dark:bg-gray-900 shadow-sm placeholder:text-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition [&::-webkit-search-cancel-button]:hidden"
                />
                {filters.search && (
                    <button
                        type="button"
                        onClick={handleClearSearch}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                        <IoCloseCircleOutline size={24} />
                    </button>
                )}
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
                <p className="text-gray-600 dark:text-gray-400" aria-live="polite">
                    {loading && materialList.length === 0 ? (filters.search.trim() ? 'Searching resources…' : 'Loading resources…') : totalCount !== null ? `${totalCount} ${totalCount === 1 ? 'result' : 'results'}` : ''}
                    {filtersActive && <button type="button" onClick={clearFilters} className="ml-3 underline underline-offset-4 hover:text-gray-900 dark:hover:text-white">Clear filters</button>}
                </p>
                <div className="inline-flex rounded-md border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 p-0.5" role="group" aria-label="Sort">
                    {[['Newest', true], ['Top rated', false]].map(([label, val]) => (
                        <button
                            type="button"
                            key={label}
                            onClick={() => sortByRecent !== val && toggleSort()}
                            aria-pressed={sortByRecent === val}
                            className={`px-3 py-1 rounded text-sm ${sortByRecent === val ? 'bg-gray-100 dark:bg-white/10 font-medium' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <MaterialPreviewModal
                onReport={() => setReportingMaterialId(previewMaterial?._id)}
                isOpen={!!previewMaterial}
                onClose={() => setPreviewMaterial(null)}
                material={previewMaterial}
                currentUserId={currentUserId}
                role={role}
                setModRemoveMaterialId={setModRemoveMaterialId}
            />

            <div className="flex flex-col gap-3">
                {loadError && materialList.length === 0 ? (
                    <div className="text-center py-14 col-span-full surface">
                        <CloudOff className="mx-auto text-zinc-400 mb-3" size={36} />
                        <p className="font-medium">We couldn't load the materials</p>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">The server may be waking up or offline. Please try again.</p>
                        <button type="button" onClick={() => { setRetryTick(t => t + 1); }} className="btn-primary mt-4">Try again</button>
                    </div>
                ) : loading && materialList.length === 0 ? (
                    Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="surface p-5 space-y-3"><div className="skeleton h-3 w-40" /><div className="skeleton h-6 w-2/3" /><div className="skeleton h-4 w-full" /><div className="skeleton h-4 w-4/5" /></div>
                    ))
                ) : !loading && materialList.length === 0 ? (
                    <div className="text-center py-14 col-span-full surface">
                        <SearchX className="mx-auto text-zinc-400 mb-3" size={36} />
                        <p className="font-medium">
                            No materials found{filters.search ? ` for "${filters.search}"` : ""}
                        </p>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Try different filters, or be the first to upload one.</p>
                        {filters.search && (
                            <button
                                type="button"
                                onClick={() => {
                                    setFilters(prev => ({ ...prev, search: "" }));
                                }}
                                className="btn-secondary mt-4"
                            >
                                Clear Search
                            </button>
                        )}
                    </div>
                ) : (
                    materialList.map((material, index) => (
                        <div
                            key={material._id}
                            ref={index === materialList.length - 1 ? lastMaterialRef : null}
                        >
                            <MaterialCard
                                setModRemoveMaterialId={setModRemoveMaterialId}
                                role={role}
                                onReport={() => setReportingMaterialId(material._id)}
                                material={material}
                                isDeleting={deletingId === material._id}
                                currentUserId={currentUserId}
                                onUpvote={handleUpvote}
                                setPreviewMaterial={setPreviewMaterial}
                                saved={savedIds.has(material._id)}
                                onToggleSave={handleToggleSave}
                                confirmingDeleteId={confirmingDeleteId}
                                setConfirmingDeleteId={setConfirmingDeleteId}
                                onDelete={onDelete}
                                setBanUser={setBanUser}
                            />
                        </div>
                    ))
                )}
            </div>

            {loading && materialList.length > 0 && <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">Loading more resources…</p>}
            {!loading && !hasMore && !filters.search && materialList.length > 0 && (
                <p className="text-center text-gray-400 dark:text-gray-500">You've reached the end of the list.</p>
            )}

            {reportingMaterialId && (
                <ReportMaterial
                    materialId={reportingMaterialId}
                    onClose={() => setReportingMaterialId(null)}
                />
            )}

            {modRemoveMaterialId && (
                <ModeratorRemoveModal
                    materialId={modRemoveMaterialId}
                    onClose={() => setModRemoveMaterialId(null)}
                    onRemoved={(id) => {
                        setMaterialList(prev => prev.filter(m => m._id.toString() !== id.toString()));
                    }}
                />
            )}
            {banUser && (
                <BanUserModal
                    user={banUser}
                    onClose={(info) => {
                        const bannedId = banUser?.id;
                        setBanUser(null);
                        if (info?.success && bannedId) {
                            setMaterialList(prev => prev.filter(m => m.uploadedBy?._id !== bannedId));
                        }
                    }}
                />
            )}
            </div>
        </div>
    );
};

export default Dashboard;