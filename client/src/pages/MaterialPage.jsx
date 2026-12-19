import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import toast from '../utils/toast';
import { Download, Bookmark, Share2, Flag, ThumbsUp, Trash2, ArrowLeft, Pencil, BookOpen, GraduationCap } from "lucide-react";
import api from "../config/api";
import getDownloadUrl from "../utils/getDownloadUrl";
import { typeLabel, semesterLabel } from "../utils/materialMeta";
import MaterialRow from "../components/MaterialRow";
import ReportMaterial from "./ReportMaterial";
import ModeratorRemoveModal from "../components/ModeratorRemoveModal";
import StudyPanel from "../components/StudyPanel";
import OverflowMenu from "../components/OverflowMenu";
import EditMaterialModal from "../components/EditMaterialModal";
dayjs.extend(relativeTime);

const quiet = "btn-secondary !px-3";

export default function MaterialPage({ currentUserId, role }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const [m, setM] = useState(null);
    const [state, setState] = useState("loading"); // loading | ok | missing | error
    const [related, setRelated] = useState([]);
    const [saved, setSaved] = useState(false);
    const [reporting, setReporting] = useState(false);
    const [modRemove, setModRemove] = useState(false);
    const [viewerLoaded, setViewerLoaded] = useState(false);
    const [editing, setEditing] = useState(false);
    const [pane, setPane] = useState("note"); // mobile: note | study

    useEffect(() => {
        setState("loading"); setM(null); setViewerLoaded(false);
        api.get(`/materials/${id}/public`)
            .then((res) => { setM(res.data); setState("ok"); document.title = `${res.data.title} · MindStash`; })
            .catch((err) => setState(err.response?.status === 404 ? "missing" : "error"));
        return () => { document.title = "MindStash"; };
    }, [id]);

    useEffect(() => {
        if (!m) return;
        const params = { program: m.program, branch: m.branch, semester: m.semester, limit: 7 };
        if (m.subject) params.subject = m.subject;
        api.get("/materials", { params })
            .then((res) => setRelated((res.data.materials || []).filter((x) => x._id !== m._id).slice(0, 6)))
            .catch(() => setRelated([]));
    }, [m]);

    useEffect(() => {
        if (!currentUserId) { setSaved(false); return; }
        api.get("/saved/ids", { withCredentials: true })
            .then((res) => setSaved(res.data.ids.includes(id)))
            .catch(() => { });
    }, [currentUserId, id]);

    const needLogin = () => navigate("/auth", { state: { notice: "Log in to continue." } });

    const toggleSave = async () => {
        if (!currentUserId) return needLogin();
        try {
            const res = await api.post(`/materials/${id}/save`, {}, { withCredentials: true });
            setSaved(res.data.saved);
            toast.success(res.data.saved ? "Saved to your notes" : "Removed from your saved notes");
        } catch { toast.error("Could not update your saved notes"); }
    };

    const toggleUpvote = async () => {
        if (!currentUserId) return needLogin();
        const flip = (prev) => ({
            ...prev,
            upvotes: prev.upvotes.includes(currentUserId) ? prev.upvotes.filter((u) => u !== currentUserId) : [...prev.upvotes, currentUserId],
        });
        setM(flip); // optimistic; reverted below if the request fails
        try {
            await api.post(`/materials/${id}/upvote`, {}, { withCredentials: true });
        } catch {
            setM(flip);
            toast.error("Couldn't update your upvote. Try again.");
        }
    };

    const share = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) { await navigator.share({ title: m.title, url }); return; }
            await navigator.clipboard.writeText(url);
            toast.success("Link copied to clipboard");
        } catch { /* user cancelled */ }
    };

    const download = () => {
        const a = document.createElement("a");
        a.href = getDownloadUrl(m.program, m.branch, m.semester, m.fileUrl);
        a.download = "";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
    };

    if (state === "loading") {
        return (
            <div className="max-w-6xl mx-auto pt-8 space-y-4">
                <div className="skeleton h-4 w-48" /><div className="skeleton h-9 w-2/3" /><div className="skeleton h-[60vh] w-full" />
            </div>
        );
    }
    if (state !== "ok") {
        return (
            <div className="max-w-xl mx-auto pt-24 text-center">
                <h1 className="text-2xl font-semibold">{state === "missing" ? "This note isn't available" : "Couldn't load this note"}</h1>
                <p className="mt-2 text-gray-600 dark:text-gray-400">{state === "missing" ? "It may have been removed by the uploader or a moderator." : "Check your connection and try again."}</p>
                <Link to="/browse" className="btn-primary mt-6">Back to browse</Link>
            </div>
        );
    }

    const isUploader = currentUserId && m.uploadedBy?._id === currentUserId;
    const canEdit = isUploader || role === "moderator";
    const upvoted = m.upvotes?.includes(currentUserId);

    return (
        <div className="max-w-7xl mx-auto pt-4 pb-10">
            <Link to="/browse" className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-3">
                <ArrowLeft size={15} /> All notes
            </Link>

            <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-4">
                <div className="min-w-0">
                    <p className="text-sm text-gray-600 dark:text-gray-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {m.subject
                            ? <span className="font-semibold text-gray-900 dark:text-gray-100">{m.subject}</span>
                            : canEdit && <button onClick={() => setEditing(true)} className="text-indigo-700 dark:text-indigo-300 hover:underline">Add subject</button>}
                        {m.subject && m.courseCode && <span className="text-xs text-gray-500 dark:text-gray-400">{m.courseCode}</span>}
                        <span className="tag">{typeLabel(m.type)}</span>
                        <span>{m.program} {m.branch} · {semesterLabel(m.semester)}</span>
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold leading-tight break-words">{m.title}</h1>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Uploaded by <span className="font-medium text-gray-800 dark:text-gray-200">{m.uploadedBy?.name}</span> · {dayjs(m.createdAt).fromNow()}
                    </p>
                    {m.description && <p className="mt-2 text-sm text-gray-700 dark:text-gray-300 leading-relaxed break-words max-w-3xl">{m.description}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                    <button onClick={download} className="btn-primary flex-1 justify-center lg:flex-none"><Download size={16} /> Download</button>
                    <button onClick={toggleUpvote} aria-pressed={!!upvoted} className={`${quiet} ${upvoted ? "!bg-indigo-600 !text-white !border-indigo-600" : ""}`} title="Upvote">
                        <ThumbsUp size={15} /> {m.upvotes?.length || 0}
                    </button>
                    <button onClick={toggleSave} aria-pressed={saved} aria-label={saved ? "Saved" : "Save"} title={saved ? "Saved" : "Save"} className={quiet}>
                        <Bookmark size={15} className={saved ? "fill-current text-indigo-600 dark:text-indigo-400" : ""} /> <span className="hidden sm:inline">{saved ? "Saved" : "Save"}</span>
                    </button>
                    <button onClick={share} className={quiet} title="Share" aria-label="Share"><Share2 size={15} /></button>
                    <OverflowMenu
                        items={[
                            canEdit && { label: "Edit details", icon: Pencil, onClick: () => setEditing(true) },
                            !isUploader && role !== "moderator" && !!currentUserId && { label: "Report this note", icon: Flag, onClick: () => setReporting(true), danger: true },
                            role === "moderator" && !isUploader && { label: "Remove note…", icon: Trash2, onClick: () => setModRemove(true), danger: true },
                        ]}
                    />
                </div>
            </header>

            {/* Mobile switch between the note and the study tools */}
            <div className="lg:hidden mb-3 inline-flex rounded-md border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 p-0.5 text-sm" role="tablist">
                {[["note", "Note", BookOpen], ["study", "Study with AI", GraduationCap]].map(([id, label, Icon]) => (
                    <button key={id} role="tab" aria-selected={pane === id} onClick={() => setPane(id)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded ${pane === id ? "bg-gray-100 dark:bg-white/10 font-medium" : "text-gray-500"}`}>
                        <Icon size={14} /> {label}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_420px] gap-4 items-start">
                <div className={pane === "note" ? "" : "hidden lg:block"}>
                    <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 overflow-hidden relative">
                        {!viewerLoaded && <div className="absolute inset-0 skeleton rounded-none" aria-hidden />}
                        {m.fileType === "pdf" ? (
                            <iframe title={m.title} src={m.fileUrl} onLoad={() => setViewerLoaded(true)} className="relative w-full h-[70vh] lg:h-[calc(100vh-15rem)] min-h-[420px] bg-white" />
                        ) : (
                            <div className="lg:h-[calc(100vh-15rem)] lg:overflow-auto">
                                <img src={m.fileUrl} alt={m.title} onLoad={() => setViewerLoaded(true)} className="relative w-full object-contain mx-auto" />
                            </div>
                        )}
                    </div>
                    <p className="mt-2 text-xs text-gray-500">Preview not loading on your phone? Use Download.</p>
                </div>

                <div className={`lg:sticky lg:top-20 lg:h-[calc(100vh-15rem)] min-h-[420px] ${pane === "study" ? "" : "hidden lg:block"}`}>
                    <StudyPanel material={m} loggedIn={!!currentUserId} />
                </div>
            </div>

            <div className="mt-8">
                <section>
                    <h2 className="text-base font-semibold mb-1">{m.subject ? `More in ${m.subject}` : `More from ${semesterLabel(m.semester)}`}</h2>
                    {related.length === 0 ? (
                        <p className="text-sm text-gray-500 dark:text-gray-400 py-2">Nothing else here yet.</p>
                    ) : (
                        <div className="grid sm:grid-cols-2 gap-x-6">{related.map((r) => <MaterialRow key={r._id} material={r} />)}</div>
                    )}
                </section>
            </div>

            {editing && <EditMaterialModal material={m} onClose={() => setEditing(false)} onSaved={(u) => setM((prev) => ({ ...prev, ...u }))} />}
            {reporting && <ReportMaterial materialId={m._id} onClose={() => setReporting(false)} />}
            {modRemove && <ModeratorRemoveModal materialId={m._id} onClose={() => setModRemove(false)} onRemoved={() => navigate("/browse")} />}
        </div>
    );
}
