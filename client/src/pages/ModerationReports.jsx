import React, { useEffect, useRef, useState } from "react";
import { Eye, Flag, X } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import api from "../config/api.js";
import toast from '../utils/toast';
import PageHeader from "../components/PageHeader.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import BackLink from "../components/BackLink.jsx";
import useRuleTitles from "../utils/useRuleTitles.js";
import { semesterLabel } from "../utils/materialMeta.js";
dayjs.extend(relativeTime);

const TABS = [["pending", "Pending"], ["accepted", "Accepted"], ["rejected", "Rejected"], ["resolved", "Resolved"], ["all", "All"]];

const Field = ({ label, children }) => (
    <div className="min-w-0">
        <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
        <dd className="text-sm mt-0.5 break-words">{children}</dd>
    </div>
);

const ModerationReports = () => {
    const [reports, setReports] = useState([]);
    const [statusFilter, setStatusFilter] = useState("pending");
    const [loading, setLoading] = useState(false);
    const [handlingId, setHandlingId] = useState(null);
    const [comments, setComments] = useState({});
    const [confirmAccept, setConfirmAccept] = useState(null);
    const [previewMaterial, setPreviewMaterial] = useState(null);
    const ruleTitle = useRuleTitles();

    const latestRequest = useRef(0);
    const fetchReports = async () => {
        const mine = ++latestRequest.current;
        setLoading(true);
        try {
            const { data } = await api.get(`/reports/moderation?status=${statusFilter}`, { withCredentials: true });
            if (mine !== latestRequest.current) return; // a newer tab was clicked meanwhile
            setReports(data);
        } catch (err) {
            console.error("Error fetching reports:", err);
            toast.error("Could not load reports");
        } finally {
            if (mine === latestRequest.current) setLoading(false);
        }
    };

    useEffect(() => { setConfirmAccept(null); fetchReports(); }, [statusFilter]);

    const handleReport = async (id, action) => {
        setHandlingId(id);
        try {
            await api.patch(`/reports/${id}/handle`, { action, comment: comments[id] || "" }, { withCredentials: true });
            setComments((p) => ({ ...p, [id]: "" }));
            setConfirmAccept(null);
            fetchReports();
            toast.success(action === "accept" ? "Report accepted and note removed" : "Report dismissed");
        } catch (err) {
            console.error("Failed to handle report:", err);
            toast.error("Could not update this report");
        } finally {
            setHandlingId(null);
        }
    };

    const handlePreview = async (materialId) => {
        try {
            const { data } = await api.get(`/materials/${materialId}`, { withCredentials: true });
            setPreviewMaterial(data);
        } catch {
            toast.error("Could not load this note. It may have been removed.");
        }
    };

    return (
        <div className="max-w-4xl mx-auto pt-8">
            <BackLink to="/moderation">Moderation</BackLink>
            <PageHeader title="Reports" subtitle="Review what students have flagged. Accepting a report removes the note." />

            <div className="flex max-w-full overflow-x-auto rounded-lg border border-gray-200 dark:border-white/10 p-0.5 mb-5 sm:inline-flex">
                {TABS.map(([v, l]) => (
                    <button type="button" key={v} onClick={() => setStatusFilter(v)} className={`px-3 sm:px-3.5 py-1.5 text-sm rounded-md transition shrink-0 ${statusFilter === v ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}`}>{l}</button>
                ))}
            </div>

            {loading ? (
                <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="skeleton h-40 w-full" />)}</div>
            ) : reports.length === 0 ? (
                <div className="surface py-14 text-center">
                    <Flag className="mx-auto text-gray-400" size={26} />
                    <p className="mt-3 font-medium">{statusFilter === "pending" ? "Nothing waiting for review" : "No reports here"}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">New reports will show up in this list.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {reports.map((r) => {
                        const uploader = r.uploadedBy?.name || r.snapshot?.uploadedBy?.name;
                        const isConfirming = confirmAccept === r._id;
                        return (
                            <article key={r._id} className="surface">
                                <header className="flex items-start justify-between gap-3 p-4 sm:p-5 pb-0 sm:pb-0">
                                    <div className="min-w-0">
                                        <h2 className="font-semibold truncate">{r.materialTitle}</h2>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Reported {dayjs(r.createdAt).fromNow()}</p>
                                    </div>
                                    <StatusBadge status={r.status} />
                                </header>

                                <div className="p-4 sm:p-5 space-y-4">
                                    <blockquote className="border-l-2 border-gray-300 dark:border-white/20 pl-3 text-sm">{r.reason}</blockquote>

                                    {r.brokenRules?.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {r.brokenRules.map((rule) => <span key={rule} className="tag">{ruleTitle(rule)}</span>)}
                                        </div>
                                    )}

                                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <Field label="Reported by">{r.reportedBy?.name}<span className="block text-xs text-gray-500 dark:text-gray-400 truncate">{r.reportedBy?.email}</span></Field>
                                        <Field label="Uploaded by">{uploader}<span className="block text-xs text-gray-500 dark:text-gray-400 truncate">{r.uploadedBy?.email || "email unavailable"}</span></Field>
                                        <Field label="Course">{[r.snapshot?.program, r.snapshot?.branch].filter(Boolean).join(" · ")}{r.snapshot?.semester ? <span className="block text-xs text-gray-500 dark:text-gray-400">{semesterLabel(r.snapshot.semester)}</span> : null}</Field>
                                    </dl>

                                    {r.status !== "pending" && (r.reviewedBy || r.moderatorComment) && (
                                        <div className="rounded-lg bg-gray-50 dark:bg-white/5 p-3 text-sm">
                                            {r.reviewedBy && <p className="text-xs text-gray-500 dark:text-gray-400">Reviewed by {r.reviewedBy.name}</p>}
                                            {r.moderatorComment && <p className="mt-1">{r.moderatorComment}</p>}
                                        </div>
                                    )}

                                    {r.materialId && (
                                        <button type="button" onClick={() => handlePreview(r.materialId)} className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:underline">
                                            <Eye size={15} /> Preview note
                                        </button>
                                    )}
                                </div>

                                {r.status === "pending" && (
                                    <footer className="border-t border-gray-200 dark:border-white/10 p-4 sm:p-5 space-y-3">
                                        <textarea
                                            rows={2}
                                            className="input"
                                            placeholder="Note for the reporter and uploader (optional)"
                                            value={comments[r._id] || ""}
                                            onChange={(e) => setComments((p) => ({ ...p, [r._id]: e.target.value }))}
                                        />
                                        {isConfirming ? (
                                            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 dark:bg-amber-500/10 p-3">
                                                <p className="text-sm flex-1 min-w-[12rem]">This permanently removes the note from MindStash.</p>
                                                <button disabled={handlingId === r._id} className="btn-primary" onClick={() => handleReport(r._id, "accept")}>Yes, remove it</button>
                                                <button className="btn-ghost" onClick={() => setConfirmAccept(null)}>Cancel</button>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col-reverse sm:flex-row gap-2 [&>button]:justify-center">
                                                <button disabled={handlingId === r._id} className="btn-secondary" onClick={() => handleReport(r._id, "reject")}>Dismiss report</button>
                                                <button disabled={handlingId === r._id} className="btn-primary" onClick={() => setConfirmAccept(r._id)}>Accept and remove note…</button>
                                            </div>
                                        )}
                                    </footer>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {previewMaterial && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setPreviewMaterial(null)}>
                    <div className="surface !shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-white/10">
                            <h2 className="font-semibold truncate">{previewMaterial.title}</h2>
                            <button onClick={() => setPreviewMaterial(null)} aria-label="Close" className="p-1 rounded text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"><X size={18} /></button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {previewMaterial.description && <p className="text-sm whitespace-pre-wrap">{previewMaterial.description}</p>}
                            <div className="bg-gray-100 dark:bg-white/5 rounded-md p-2 flex justify-center">
                                {previewMaterial.fileType === "pdf"
                                    ? <iframe src={previewMaterial.fileUrl} title="Preview" className="w-full h-[480px] rounded" />
                                    : <img src={previewMaterial.fileUrl} alt="Preview" className="max-h-[480px] w-auto rounded" />}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModerationReports;
