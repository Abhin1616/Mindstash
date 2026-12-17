import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import toast from "react-hot-toast";
import { Download, Bookmark, Share2, Sparkles, Flag, ThumbsUp, Trash2, Link2, ArrowLeft } from "lucide-react";
import api from "../config/api";
import getDownloadUrl from "../utils/getDownloadUrl";
import { typeLabel } from "../utils/materialMeta";
import MaterialRow from "../components/MaterialRow";
import ReportMaterial from "./ReportMaterial";
import ModeratorRemoveModal from "../components/ModeratorRemoveModal";
dayjs.extend(relativeTime);

const quiet = "inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-white/15 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors disabled:opacity-50";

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

    const needLogin = () => { toast.error("Log in first"); navigate("/auth"); };

    const toggleSave = async () => {
        if (!currentUserId) return needLogin();
        try {
            const res = await api.post(`/materials/${id}/save`, {}, { withCredentials: true });
            setSaved(res.data.saved);
            toast.success(res.data.saved ? "Saved to your stash" : "Removed from your stash");
        } catch { toast.error("Could not update saved notes"); }
    };

    const toggleUpvote = async () => {
        if (!currentUserId) return needLogin();
        try {
            await api.post(`/materials/${id}/upvote`, {}, { withCredentials: true });
            setM((prev) => ({
                ...prev,
                upvotes: prev.upvotes.includes(currentUserId) ? prev.upvotes.filter((u) => u !== currentUserId) : [...prev.upvotes, currentUserId],
            }));
        } catch { toast.error("Could not upvote"); }
    };

    const share = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) { await navigator.share({ title: m.title, url }); return; }
            await navigator.clipboard.writeText(url);
            toast.success("Link copied");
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
            <div className="max-w-4xl mx-auto px-4 pt-10 space-y-4">
                <div className="skeleton h-4 w-48" /><div className="skeleton h-9 w-2/3" /><div className="skeleton h-[60vh] w-full" />
            </div>
        );
    }
    if (state !== "ok") {
        return (
            <div className="max-w-xl mx-auto px-4 pt-24 text-center">
                <h1 className="text-2xl font-semibold">{state === "missing" ? "This note isn't available" : "Couldn't load this note"}</h1>
                <p className="mt-2 text-gray-600 dark:text-gray-400">{state === "missing" ? "It may have been removed by the uploader or a moderator." : "Check your connection and try again."}</p>
                <Link to="/" className="btn-primary mt-6">Back to browse</Link>
            </div>
        );
    }

    const isUploader = currentUserId && m.uploadedBy?._id === currentUserId;
    const upvoted = m.upvotes?.includes(currentUserId);
    const askAi = `/chat?material=${m._id}&title=${encodeURIComponent(m.title)}`;

    return (
        <div className="max-w-5xl mx-auto px-4 pt-6 pb-10">
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4">
                <ArrowLeft size={15} /> All notes
            </Link>

            <div className="grid lg:grid-cols-[1fr_280px] gap-8 items-start">
                <div className="min-w-0">
                    <p className="text-sm text-gray-600 dark:text-gray-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {m.subject && <span className="font-semibold text-gray-900 dark:text-gray-100">{m.subject}</span>}
                        <span className="px-1.5 py-0.5 rounded bg-gray-200/70 dark:bg-white/10 text-xs font-medium">{typeLabel(m.type)}</span>
                        <span>{m.program} {m.branch} · Semester {m.semester}</span>
                    </p>
                    <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold leading-tight break-words">{m.title}</h1>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Uploaded by <span className="font-medium text-gray-800 dark:text-gray-200">{m.uploadedBy?.name}</span> · {dayjs(m.createdAt).fromNow()}
                    </p>
                    {m.description && <p className="mt-4 text-gray-700 dark:text-gray-300 leading-relaxed break-words">{m.description}</p>}

                    <div className="mt-5 flex flex-wrap gap-2">
                        <button onClick={download} className="btn-primary"><Download size={16} /> Download</button>
                        <button onClick={toggleUpvote} aria-pressed={!!upvoted} className={`${quiet} ${upvoted ? "!bg-indigo-600 !text-white !border-indigo-600" : ""}`}>
                            <ThumbsUp size={15} /> {m.upvotes?.length || 0}
                        </button>
                        <button onClick={toggleSave} aria-pressed={saved} className={quiet}>
                            <Bookmark size={15} className={saved ? "fill-current text-indigo-600 dark:text-indigo-400" : ""} /> {saved ? "Saved" : "Save"}
                        </button>
                        <button onClick={share} className={quiet}><Share2 size={15} /> Share</button>
                        {currentUserId && <Link to={askAi} className={quiet}><Sparkles size={15} /> Ask AI</Link>}
                    </div>

                    {/* Viewer */}
                    <div className="mt-6 rounded-lg border border-gray-300 dark:border-white/10 bg-gray-100 dark:bg-white/5 overflow-hidden relative">
                        {!viewerLoaded && <div className="absolute inset-0 skeleton rounded-none" aria-hidden />}
                        {m.fileType === "pdf" ? (
                            <iframe title={m.title} src={m.fileUrl} onLoad={() => setViewerLoaded(true)} className="relative w-full h-[75vh] bg-white" />
                        ) : (
                            <img src={m.fileUrl} alt={m.title} onLoad={() => setViewerLoaded(true)} className="relative w-full max-h-[80vh] object-contain mx-auto" />
                        )}
                    </div>
                    <p className="mt-2 text-xs text-gray-500">Preview not loading on your phone? Use Download.</p>

                    <div className="mt-6 flex gap-4 text-sm text-gray-500 dark:text-gray-400">
                        {!isUploader && role !== "moderator" && (
                            <button onClick={() => (currentUserId ? setReporting(true) : needLogin())} className="inline-flex items-center gap-1.5 hover:text-red-600"><Flag size={14} /> Report this upload</button>
                        )}
                        {role === "moderator" && !isUploader && (
                            <button onClick={() => setModRemove(true)} className="inline-flex items-center gap-1.5 text-red-600"><Trash2 size={14} /> Remove (moderator)</button>
                        )}
                        <button onClick={share} className="inline-flex items-center gap-1.5 hover:text-gray-900 dark:hover:text-white sm:hidden"><Link2 size={14} /> Copy link</button>
                    </div>
                </div>

                <aside className="lg:sticky lg:top-20">
                    <h2 className="text-base font-semibold mb-1">{m.subject ? `More in ${m.subject}` : `More from Semester ${m.semester}`}</h2>
                    {related.length === 0 ? (
                        <p className="text-sm text-gray-500 dark:text-gray-400 py-2">Nothing else here yet.</p>
                    ) : (
                        <div>{related.map((r) => <MaterialRow key={r._id} material={r} />)}</div>
                    )}
                </aside>
            </div>

            {reporting && <ReportMaterial materialId={m._id} onClose={() => setReporting(false)} />}
            {modRemove && <ModeratorRemoveModal materialId={m._id} onClose={() => setModRemove(false)} onRemoved={() => { toast.success("Removed"); navigate("/"); }} />}
        </div>
    );
}
