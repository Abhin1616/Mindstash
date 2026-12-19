import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import toast from '../utils/toast';
import api from "../config/api";
import { MATERIAL_TYPES } from "../utils/materialMeta";
import SubjectInput from "./SubjectInput";
import { looksLikeAcronym, ACRONYM_MESSAGE } from "../utils/subject";

export default function EditMaterialModal({ material, onClose, onSaved }) {
    const [form, setForm] = useState({
        title: material.title || "",
        subject: material.subject || "",
        courseCode: material.courseCode || "",
        type: material.type || "notes",
        description: material.description || "",
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [options, setOptions] = useState([]);

    useEffect(() => {
        api.get("/subjects", { params: { program: material.program, branch: material.branch, semester: material.semester, min: 1, limit: 100 } })
            .then((r) => setOptions(r.data.subjects || []))
            .catch(() => { });
    }, [material.program, material.branch, material.semester]);

    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && !e.defaultPrevented && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        if (!form.title.trim()) return setError("Title is required");
        if (looksLikeAcronym(form.subject)) return setError(ACRONYM_MESSAGE);
        if (form.subject.trim() && form.subject.trim().length < 2) return setError("Subject must be at least 2 characters");
        setSaving(true); setError("");
        try {
            const res = await api.patch(`/materials/${material._id}`, form, { withCredentials: true });
            toast.success("Changes saved");
            onSaved(res.data.material);
            onClose();
        } catch (err) {
            setError(err.response?.data?.error || "Could not save your changes. Please try again.");
        } finally { setSaving(false); }
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
            <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="surface !shadow-xl w-full max-w-md p-6 relative space-y-4" role="dialog" aria-label="Edit details">
                <button type="button" onClick={onClose} aria-label="Close" className="absolute top-4 right-4 p-1 rounded text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"><X size={18} /></button>
                <h2 className="text-lg font-semibold">Edit details</h2>
                <div>
                    <label className="label" htmlFor="em-title">Title</label>
                    <input id="em-title" className="input" maxLength={100} value={form.title} onChange={set("title")} />
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_150px] gap-3">
                    <div>
                        <label className="label" htmlFor="em-subject">Subject</label>
                        <SubjectInput id="em-subject" value={form.subject} onChange={(v) => setForm((f) => ({ ...f, subject: v }))} options={options} placeholder="Full subject name, e.g. Database Management Systems" />
                    </div>
                    <div>
                        <label className="label" htmlFor="em-type">Type</label>
                        <select id="em-type" className="input" value={form.type} onChange={set("type")}>
                            {MATERIAL_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                    </div>
                </div>
                <div>
                    <label className="label" htmlFor="em-code">Course code (optional)</label>
                    <input id="em-code" className="input" maxLength={20} value={form.courseCode} onChange={set("courseCode")} placeholder="e.g. CS301" />
                </div>
                <div>
                    <label className="label" htmlFor="em-desc">Description</label>
                    <textarea id="em-desc" rows={3} className="input resize-none" maxLength={500} value={form.description} onChange={set("description")} />
                </div>
                {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
                    <button className="btn-primary" disabled={saving}>{saving && <Loader2 size={15} className="animate-spin" />} Save</button>
                </div>
            </form>
        </div>
    );
}
