import React, { useEffect, useState, useRef } from 'react';
import MaterialCard from '../components/MaterialCard.jsx';
import MaterialFilters from '../components/MaterialFilters.jsx';
import MaterialPreviewModal from '../components/MaterialPreviewModal.jsx';
import ReportMaterial from './ReportMaterial.jsx';
import ModeratorRemoveModal from '../components/ModeratorRemoveModal.jsx';
import api from '../config/api.js';
import BanUserModal from './BanUserModal.jsx';
import { IoCloseCircleOutline } from 'react-icons/io5';
import { Search, SearchX, CloudOff } from 'lucide-react';
import toast from 'react-hot-toast';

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
    const [retryTick, setRetryTick] = useState(0);

    const handleUpvote = async (materialId) => {
        try {
            const res = await api.post(
                `/materials/${materialId}/upvote`,
                {},
                { withCredentials: true }
            );

            setMaterialList(prev =>
                prev.map(material =>
                    material._id === materialId
                        ? {
                            ...material,
                            upvotes: material.upvotes.includes(currentUserId)
                                ? material.upvotes.filter(id => id !== currentUserId)
                                : [...material.upvotes, currentUserId],
                        }
                        : material
                )
            );
        } catch (err) {
            console.error('Upvote error:', err);
        }
    };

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
            toast.success("Material deleted sucessfully")
        } catch (error) {
            console.error("Delete error:", error.response?.data || error);
        } finally {
            setDeletingId(null);
        }
    };

    useEffect(() => {
        let query = `program=${filters.program}&branch=${filters.branch}&semester=${filters.semester}&sort=${sortByRecent ? 'recent' : 'top'}&page=${page}`;
        if (filters.search.trim()) {
            query += `&search=${encodeURIComponent(filters.search.trim())}`;
        }
        activeQueryRef.current = query;

        const fetchMaterials = async () => {
            setLoading(true);
            setLoadError(false);
            try {
                const res = await api.get(`/materials?${query}`);
                if (activeQueryRef.current !== query) return;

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
                setLoading(false);
            }
        };

        fetchMaterials();
    }, [page, filters, sortByRecent, retryTick]);

    useEffect(() => {
        if (loading || !hasMore || !lastMaterialRef.current) return;

        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting) {
                    setTimeout(() => {
                        setPage(prev => prev + 1);
                    }, 250);
                }
            },
            { threshold: 1 }
        );

        observer.observe(lastMaterialRef.current);
        return () => observer.disconnect();
    }, [loading, hasMore, materialList]);

    return (
        <div className="max-w-6xl mx-auto p-4 space-y-6">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Browse study materials</h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Filter by program, branch and semester, or search by keyword.</p>
            </div>
            <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                <input
                    type="text"
                    placeholder="Search by title or description…"
                    aria-label="Search materials"
                    value={filters.search}
                    onChange={handleSearchChange}
                    className="w-full py-3 pl-11 pr-10 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition"
                />
                {filters.search && (
                    <button
                        onClick={handleClearSearch}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                        <IoCloseCircleOutline size={24} />
                    </button>
                )}
            </div>

            <MaterialFilters
                filters={filters}
                setFilters={setFilters}
                sortByRecent={sortByRecent}
                toggleSort={toggleSort}
                programs={programs}
            />

            <MaterialPreviewModal
                onReport={() => setReportingMaterialId(previewMaterial?._id)}
                isOpen={!!previewMaterial}
                onClose={() => setPreviewMaterial(null)}
                material={previewMaterial}
                currentUserId={currentUserId}
                role={role}
                setModRemoveMaterialId={setModRemoveMaterialId}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {loadError && materialList.length === 0 ? (
                    <div className="text-center py-14 col-span-full surface">
                        <CloudOff className="mx-auto text-zinc-400 mb-3" size={36} />
                        <p className="font-medium">Couldn't load materials</p>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">The server may be waking up or offline. Please try again.</p>
                        <button onClick={() => { setRetryTick(t => t + 1); }} className="btn-primary mt-4">Try again</button>
                    </div>
                ) : loading && materialList.length === 0 ? (
                    Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="p-3 sm:p-4">
                            <div className="surface p-5 min-h-[260px] space-y-3">
                                <div className="skeleton h-5 w-2/3" />
                                <div className="skeleton h-3 w-full" />
                                <div className="skeleton h-3 w-5/6" />
                                <div className="skeleton h-3 w-1/3 mt-6" />
                                <div className="flex gap-2 pt-10"><div className="skeleton h-9 w-24" /><div className="skeleton h-9 w-24" /></div>
                            </div>
                        </div>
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
                                currentUserId={currentUserId}
                                onUpvote={handleUpvote}
                                setPreviewMaterial={setPreviewMaterial}
                                confirmingDeleteId={confirmingDeleteId}
                                setConfirmingDeleteId={setConfirmingDeleteId}
                                onDelete={onDelete}
                                setBanUser={setBanUser}
                            />
                        </div>
                    ))
                )}
            </div>

            {loading && materialList.length > 0 && <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">Loading more…</p>}
            {!loading && !hasMore && !filters.search && materialList.length > 0 && (
                <p className="text-center text-gray-400 dark:text-gray-500">No more materials.</p>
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
                <BanUserModal user={banUser} onClose={() => setBanUser(null)} />
            )}
        </div>
    );
};

export default Dashboard;