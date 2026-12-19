import React, { useEffect, useState } from 'react';
import { UploadCloud, Loader2, FileText, X } from 'lucide-react';
import toast from '../utils/toast';
import { Link, useNavigate } from 'react-router-dom';
import api from '../config/api';
import { MATERIAL_TYPES, typeLabel, semesterLabel } from '../utils/materialMeta';
import SubjectInput from '../components/SubjectInput';
import { looksLikeAcronym, ACRONYM_MESSAGE } from '../utils/subject';

const UploadMaterial = ({ currentUserId, programs }) => {
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState({});
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [subject, setSubject] = useState('');
    const [courseCode, setCourseCode] = useState('');
    const [type, setType] = useState('notes');
    const [subjectOptions, setSubjectOptions] = useState([]);
    const [file, setFile] = useState(null);
    const [errors, setErrors] = useState({});
    const [uploading, setUploading] = useState(false);
    const [editableSemester, setEditableSemester] = useState('');
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        api.get('/profile', { withCredentials: true })
            .then((res) => {
                setCurrentUser(res.data);
                setEditableSemester(res.data.semester?.toString() || '');
            })
            .catch((err) => console.error(err));
    }, [currentUserId]);

    // Suggest subjects other students in this course already use (even ones with a single note),
    // so spelling stays consistent. New subjects are still allowed: electives differ between colleges.
    useEffect(() => {
        if (!currentUser.program || !currentUser.branch) return;
        const params = { program: currentUser.program, branch: currentUser.branch, min: 1, limit: 100 };
        if (editableSemester) params.semester = editableSemester;
        let live = true;
        api.get('/subjects', { params })
            .then((res) => live && setSubjectOptions(res.data?.subjects || []))
            .catch(() => { });
        return () => { live = false; };
    }, [currentUser.program, currentUser.branch, editableSemester]);

    const branches = programs.find(p => p.name === currentUser.program)?.branches || [];
    const semestersCount = branches.find(b => b.name === currentUser.branch)?.semesters || 0;
    const semesterOptions = Array.from({ length: semestersCount }, (_, i) => (i + 1).toString());

    const missing = [
        !title.trim() && 'a title',
        (subject.trim().length < 2 || looksLikeAcronym(subject)) && 'a full subject name',
        !description.trim() && 'a description',
        !file && 'a file',
        !editableSemester && 'a semester',
    ].filter(Boolean);
    const ready = missing.length === 0;

    const validate = () => {
        const errs = {};
        if (!title.trim()) errs.title = 'Title is required';
        else if (title.length > 100) errs.title = 'Max 100 characters allowed';

        if (!subject.trim()) errs.subject = 'Subject is required so others can find this';
        else if (looksLikeAcronym(subject)) errs.subject = ACRONYM_MESSAGE;
        else if (subject.trim().length < 2) errs.subject = 'Subject must be at least 2 characters';
        else if (subject.length > 80) errs.subject = 'Max 80 characters allowed';

        if (!description.trim()) errs.description = 'Description is required';
        else if (description.length > 500) errs.description = 'Max 500 characters allowed';

        if (!file) {
            errs.file = 'Please upload a file';
        } else {
            const allowed = ['application/pdf', 'image/png', 'image/jpg', 'image/jpeg'];
            if (!allowed.includes(file.type)) {
                errs.file = 'Only PDF, PNG, JPG, JPEG allowed';
            } else if (file.size > 10 * 1024 * 1024) {
                errs.file = 'File size must be under 10MB';
            }
        }

        if (!editableSemester) errs.semester = 'Semester is required';

        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setUploading(true);
        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('description', description.trim());
        formData.append('subject', subject.trim());
        formData.append('courseCode', courseCode.trim());
        formData.append('type', type);
        formData.append('file', file);
        formData.append('program', currentUser.program);
        formData.append('branch', currentUser.branch);
        formData.append('semester', editableSemester);

        try {
            await api.post('/materials', formData, { withCredentials: true });
            setTitle('');
            setDescription('');
            setFile(null);
            setErrors({});
            toast.success('Note uploaded successfully');
            navigate('/uploads', { replace: true });
        } catch (err) {
            const msg = err?.response?.data?.error || 'The upload did not go through. Please try again.';
            setErrors({ form: msg });
        } finally {
            setUploading(false);
        }
    };

    const pickFile = (f) => {
        if (!f) return;
        setFile(f);
        setErrors((e) => ({ ...e, file: undefined }));
    };

    const Req = () => <span className="text-red-600 dark:text-red-400" aria-hidden="true"> *</span>;
    const field = (name) => errors[name] && <p className="text-red-600 dark:text-red-400 text-sm mt-1.5">{errors[name]}</p>;
    const sizeLabel = file ? (file.size > 1024 * 1024 ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`) : '';

    return (
        <div className="max-w-5xl mx-auto pt-8">
            <div className="mb-6">
                <h1 className="text-2xl font-semibold">Upload notes</h1>
                <p className="mt-1 text-gray-600 dark:text-gray-400">Share something that helped you. Good titles and the right subject make it easy for others to find.</p>
            </div>

            <p className="mb-4 -mt-3 text-xs text-gray-500"><span className="text-red-600 dark:text-red-400">*</span> Required</p>

            <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
                <div className="surface p-5 sm:p-6 space-y-5">
                    <div>
                        <label htmlFor="title" className="label">Title<Req /></label>
                        <input id="title" className="input" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} placeholder="Chapter, topic or paper name" />
                        {field('title')}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_200px] gap-4">
                        <div>
                            <label htmlFor="subject" className="label">Subject<Req /></label>
                            <SubjectInput id="subject" value={subject} onChange={setSubject} options={subjectOptions} invalid={!!errors.subject} placeholder="Full subject name, e.g. Database Management Systems" />
                            {field('subject')}
                        </div>
                        <div>
                            <label htmlFor="type" className="label">Type<Req /></label>
                            <select id="type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
                                {MATERIAL_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="sm:max-w-[240px]">
                        <label htmlFor="courseCode" className="label">Course code (optional)</label>
                        <input id="courseCode" className="input" value={courseCode} maxLength={20} onChange={(e) => setCourseCode(e.target.value)} placeholder="e.g. CS301" />
                        <p className="text-xs text-gray-500 mt-1.5">Only shown on the note and used in search. Notes are grouped by subject name.</p>
                    </div>

                    <div>
                        <div className="flex items-baseline justify-between">
                            <label htmlFor="description" className="label">Description<Req /></label>
                            <span className="text-xs text-gray-500">{description.length}/500</span>
                        </div>
                        <textarea id="description" rows={4} className="input resize-y" value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} placeholder="What does this cover? Mention the module, the teacher or the exam year if it helps." />
                        {field('description')}
                    </div>

                    <div>
                        <span className="label">File<Req /></span>
                        {file ? (
                            <div className="flex items-center gap-3 rounded-md border border-gray-300 dark:border-white/10 px-3 py-3">
                                <FileText size={20} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium truncate">{file.name}</p>
                                    <p className="text-xs text-gray-500">{sizeLabel}</p>
                                </div>
                                <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-white/10"><X size={16} /></button>
                            </div>
                        ) : (
                            <label
                                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
                                className={`flex flex-col items-center justify-center gap-1.5 text-center rounded-md border border-dashed px-4 py-9 cursor-pointer transition ${dragging ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10' : 'border-gray-300 dark:border-white/15 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                            >
                                <UploadCloud size={24} className="text-gray-400" />
                                <span className="text-sm"><span className="font-medium text-indigo-700 dark:text-indigo-300">Choose a file</span> or drag it here</span>
                                <span className="text-xs text-gray-500">PDF, PNG or JPG, up to 10 MB</span>
                                <input type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={(e) => pickFile(e.target.files?.[0])} />
                            </label>
                        )}
                        {field('file')}
                    </div>

                    <div className="grid grid-cols-3 gap-4 pt-1">
                        <div>
                            <label className="label">Program</label>
                            <input className="input" value={currentUser.program || ''} disabled readOnly />
                        </div>
                        <div>
                            <label className="label">Branch</label>
                            <input className="input" value={currentUser.branch || ''} disabled readOnly />
                        </div>
                        <div>
                            <label htmlFor="semester" className="label">Semester<Req /></label>
                            <select id="semester" className="input" value={editableSemester} onChange={(e) => setEditableSemester(e.target.value)}>
                                <option value="">Select</option>
                                {semesterOptions.map((sem) => <option key={sem} value={sem}>{semesterLabel(sem)}</option>)}
                            </select>
                            {field('semester')}
                        </div>
                    </div>
                    <p className="text-xs text-gray-500 -mt-2">Program and branch come from your profile. Change the semester if these notes are for a different one.</p>
                </div>

                <aside className="lg:sticky lg:top-20 space-y-4">
                    <div>
                        <p className="eyebrow mb-2">How it will look</p>
                        <div className="surface p-4">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                <span className="font-medium text-gray-800 dark:text-gray-200">{subject.trim() || 'Subject'}</span>
                                {courseCode.trim() && <span className="text-xs text-gray-500 dark:text-gray-400">{courseCode.trim()}</span>}
                                <span className="tag">{typeLabel(type)}</span>
                                <span>{currentUser.program} {currentUser.branch} · {editableSemester ? semesterLabel(editableSemester) : 'Semester'}</span>
                            </div>
                            <p className="mt-1.5 font-medium leading-snug break-words">{title.trim() || 'Your title'}</p>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-3 break-words">{description.trim() || 'Your description will show up here.'}</p>
                        </div>
                    </div>
                    {errors.form && <p role="alert" className="text-sm rounded-md bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300 px-3 py-2">{errors.form}</p>}
                    <button type="submit" disabled={uploading || !ready} className="btn-primary w-full !py-2.5 disabled:opacity-50 disabled:cursor-not-allowed">
                        {uploading ? <><Loader2 size={16} className="animate-spin" /> Uploading…</> : 'Upload'}
                    </button>
                    {!ready && !uploading && <p className="text-xs text-gray-500">Still needed: {missing.join(', ')}.</p>}
                    <p className="text-xs text-gray-500">By uploading you confirm this is yours to share and follows the <Link className="underline" to="/community-guidelines">community guidelines</Link>.</p>
                </aside>
            </form>
        </div>
    );
};

export default UploadMaterial;
