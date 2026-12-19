import React, { useEffect, useState } from 'react';
import toast from '../utils/toast';
import { Link } from 'react-router-dom';
import { Upload, Bookmark, ChevronRight } from 'lucide-react';
import api from '../config/api';

const Profile = ({ programs }) => {
    const [userData, setUserData] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({ name: '', program: '', branch: '', semester: '' });
    const [errors, setErrors] = useState({});
    const [stats, setStats] = useState(null);

    useEffect(() => {
        api.get('/profile/stats').then((r) => setStats(r.data)).catch(() => { });
    }, []);

    useEffect(() => {
        api.get('/profile', { withCredentials: true })
            .then(res => {
                setUserData(res.data);
                setFormData({
                    name: res.data.name,
                    program: res.data.program,
                    branch: res.data.branch,
                    semester: res.data.semester?.toString() ?? '',
                });
            })
            .catch(() => toast.error('Could not load your profile. Please refresh.'));
    }, []);

    const branches = programs.find(p => p.name === formData.program)?.branches || [];
    const semesters = branches.find(b => b.name === formData.branch)?.semesters || 0;
    const semesterOptions = Array.from({ length: semesters }, (_, i) => (i + 1).toString());

    const handleChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value,
            ...(field === 'program' ? { branch: '', semester: '' } : {}),
            ...(field === 'branch' ? { semester: '' } : {}),
        }));
    };

    const validate = () => {
        const errs = {};
        if (!formData.name.trim()) {
            errs.name = 'Name is required';
        } else if (formData.name.trim().length < 2 || formData.name.trim().length > 40) {
            errs.name = 'Name must be between 2 and 40 characters';
        } else if (/\s{2,}/.test(formData.name)) {
            errs.name = 'Multiple spaces are not allowed between words';
        } else if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(formData.name.trim())) {
            errs.name = 'Name must contain only alphabetic characters and single spaces';
        }

        if (!formData.program) errs.program = 'Program is required';
        if (!formData.branch) errs.branch = 'Branch is required';
        if (!formData.semester) {
            errs.semester = 'Semester is required';
        } else if (Number(formData.semester) < 1 || Number(formData.semester) > semesters) {
            errs.semester = `Semester must be between 1 and ${semesters}`;
        }

        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSave = async () => {
        if (!validate()) return;
        try {
            await api.patch('/profile', formData, { withCredentials: true });
            toast.success('Profile updated');
            setUserData(prev => ({ ...prev, ...formData, semester: Number(formData.semester) }));
            setIsEditing(false);
        } catch {
            toast.error('Could not update your profile. Please try again.');
        }
    };

    const initials = (userData?.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    const err = (k) => errors[k] && <p className="text-red-600 dark:text-red-400 text-sm mt-1.5">{errors[k]}</p>;

    if (!userData) {
        return (
            <div className="max-w-2xl mx-auto pt-10 space-y-4">
                <div className="skeleton h-16 w-64" />
                <div className="skeleton h-64 w-full" />
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto pt-8">
            <div className="flex items-center gap-4">
                <div className="grid place-items-center h-14 w-14 rounded-full bg-indigo-600 text-white text-lg font-semibold">{initials}</div>
                <div className="min-w-0">
                    <h1 className="text-2xl font-semibold truncate">{userData.name}</h1>
                    <p className="text-gray-500 dark:text-gray-400 truncate">{userData.email}</p>
                </div>
            </div>

            <dl className="mt-6 grid grid-cols-3 gap-3">
                {[['Uploads', stats?.uploads], ['Upvotes received', stats?.upvotes], ['Saved notes', stats?.saved]].map(([label, value]) => (
                    <div key={label} className="surface p-4">
                        <dd className="text-2xl font-semibold tabular-nums">{value ?? '–'}</dd>
                        <dt className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</dt>
                    </div>
                ))}
            </dl>

            <div className="mt-3 grid sm:grid-cols-2 gap-3">
                <Link to="/uploads" className="surface flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                    <Upload size={18} className="text-gray-500" />
                    <span className="flex-1 font-medium">My uploads</span>
                    <ChevronRight size={16} className="text-gray-400" />
                </Link>
                <Link to="/saved" className="surface flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                    <Bookmark size={18} className="text-gray-500" />
                    <span className="flex-1 font-medium">Saved notes</span>
                    <ChevronRight size={16} className="text-gray-400" />
                </Link>
            </div>

            <section className="surface mt-6">
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-white/10">
                    <h2 className="font-semibold">Academic details</h2>
                    {!isEditing && <button type="button" onClick={() => setIsEditing(true)} className="btn-secondary !py-1.5">Edit</button>}
                </div>

                <div className="p-5 space-y-4">
                    <div>
                        <label htmlFor="p-name" className="label">Name</label>
                        <input id="p-name" className="input" value={formData.name} disabled={!isEditing} onChange={(e) => handleChange('name', e.target.value)} />
                        {err('name')}
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="p-program" className="label">Program</label>
                            <select id="p-program" className="input" value={formData.program} disabled={!isEditing} onChange={(e) => handleChange('program', e.target.value)}>
                                <option value="">Select</option>
                                {programs.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                            </select>
                            {err('program')}
                        </div>
                        <div>
                            <label htmlFor="p-branch" className="label">Branch</label>
                            <select id="p-branch" className="input" value={formData.branch} disabled={!isEditing || !formData.program} onChange={(e) => handleChange('branch', e.target.value)}>
                                <option value="">Select</option>
                                {branches.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
                            </select>
                            {err('branch')}
                        </div>
                        <div>
                            <label htmlFor="p-sem" className="label">Semester</label>
                            <select id="p-sem" className="input" value={formData.semester} disabled={!isEditing || !formData.branch} onChange={(e) => handleChange('semester', e.target.value)}>
                                <option value="">Select</option>
                                {semesterOptions.map((o) => <option key={o} value={o}>Semester {o}</option>)}
                            </select>
                            {err('semester')}
                        </div>
                    </div>
                </div>

                {isEditing && (
                    <div className="flex justify-end gap-2 px-5 py-4 border-t border-gray-200 dark:border-white/10">
                        <button
                            className="btn-secondary"
                            onClick={() => {
                                setFormData({ name: userData.name, program: userData.program, branch: userData.branch, semester: userData.semester.toString() });
                                setErrors({});
                                setIsEditing(false);
                            }}
                        >Cancel</button>
                        <button className="btn-primary" onClick={handleSave}>Save changes</button>
                    </div>
                )}
            </section>
        </div>
    );
};

export default Profile;
