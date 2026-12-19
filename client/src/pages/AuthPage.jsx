import React, { useState, useEffect } from 'react';
import { FcGoogle } from 'react-icons/fc';
import toast from '../utils/toast';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../config/api';
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { supportEmail } from '../constants';

const AuthPage = ({ programs, setLoggedIn, setCurrentUserId, loggedIn, handleLogout }) => {
    const navigate = useNavigate();
    const notice = useLocation().state?.notice;
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        program: '',
        branch: '',
        semester: '',
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const branches = programs.find(p => p.name === formData.program)?.branches || [];
    const semesters = branches.find(b => b.name === formData.branch)?.semesters || 0;
    const semesterOptions = Array.from({ length: semesters }, (_, i) => (i + 1).toString());

    const handleChange = (name, value) => {
        setFormData(prev => ({
            ...prev,
            [name]: value,
            ...(name === 'program' ? { branch: '', semester: '' } : {}),
            ...(name === 'branch' ? { semester: '' } : {}),
        }));
    };

    const validate = () => {
        const errs = {};
        if (!isLogin) {
            if (!formData.name.trim()) {
                errs.name = 'Name is required';
            } else if (formData.name.trim().length < 2 || formData.name.trim().length > 40) {
                errs.name = 'Name must be between 2 and 40 characters';
            } else if (/\s{2,}/.test(formData.name)) {
                errs.name = 'Multiple spaces are not allowed';
            } else if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(formData.name.trim())) {
                errs.name = 'Only alphabetic characters and single spaces allowed';
            }
        }

        if (!formData.email.trim()) {
            errs.email = 'Email is required';
        } else if (!/^[\w-.]+@([\w-]+\.)+[\w-]{2,8}$/.test(formData.email.trim())) {
            errs.email = 'Invalid email format';
        }

        if (!formData.password) {
            errs.password = 'Password is required';
        } else if (!isLogin) {
            if (formData.password.length < 8 || formData.password.length > 30) {
                errs.password = 'Password must be 8-30 characters';
            } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(formData.password)) {
                errs.password = 'Must include uppercase, lowercase, number, and special character';
            }
        }

        if (!isLogin) {
            if (!formData.program) errs.program = 'Program is required';
            if (!formData.branch) errs.branch = 'Branch is required';
            if (!formData.semester) {
                errs.semester = 'Semester is required';
            } else if (Number(formData.semester) < 1 || Number(formData.semester) > semesters) {
                errs.semester = `Must be between 1 and ${semesters}`;
            }
        }

        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        const endpoint = isLogin ? '/login' : '/register';

        try {
            const { data } = await api.post(endpoint, { ...formData, email: formData.email.trim() }, { withCredentials: true });
            setLoggedIn(true);
            setCurrentUserId(data.userId);
            toast.success(data.message);
            navigate('/', { replace: true });
        } catch (err) {
            const data = err.response?.data;
            const error = data?.error || data?.message || 'Something went wrong';
            if (data?.banned) {
                toast.error(`${error} To appeal, contact ${supportEmail}.`, { duration: 7000 });
                return;
            }

            toast.error(error);
        } finally {
            setLoading(false);
        }

    };

    // Pressing Back from Google's page restores this page from the browser cache with the
    // button still spinning. Reset it whenever the page is shown again.
    useEffect(() => {
        const onShow = (e) => { if (e.persisted) setGoogleLoading(false); };
        window.addEventListener('pageshow', onShow);
        return () => window.removeEventListener('pageshow', onShow);
    }, []);

    const handleGoogleAuth = async () => {
        setGoogleLoading(true);
        try {
            window.location.href = `${import.meta.env.VITE_API_URL}/auth/google`;
        } catch (err) {
            console.error('Google Auth failed:', err);
            setGoogleLoading(false);
        }
    };

    const err = (k) => errors[k] && <p className="text-red-600 dark:text-red-400 text-sm mt-1.5">{errors[k]}</p>;

    const select = (label, field, options, disabled) => (
        <div>
            <label htmlFor={`auth-${field}`} className="label">{label}</label>
            <select id={`auth-${field}`} className="input" disabled={disabled} value={formData[field]} onChange={(e) => handleChange(field, e.target.value)}>
                <option value="">Select {label.toLowerCase()}</option>
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            {err(field)}
        </div>
    );

    if (loggedIn) {
        return (
            <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-10">
                <div className="surface p-6 w-full max-w-sm text-center">
                    <h1 className="text-lg font-semibold">You're already signed in</h1>
                    <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400">Log out first if you want to use a different account.</p>
                    <div className="mt-5 flex gap-2">
                        <button onClick={() => navigate('/')} className="btn-primary flex-1">Go to notes</button>
                        <button onClick={handleLogout} className="btn-secondary flex-1">Log out</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-10">
            <div className="w-full max-w-sm">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-semibold">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                        {isLogin ? 'Log in to upload, save notes and use the AI assistant.' : 'It takes a minute. Your program and branch help us show the right notes.'}
                    </p>
                    {notice && (
                        <p role="status" className="mt-3 inline-block rounded-md border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300">
                            {notice}
                        </p>
                    )}
                </div>

                <div className="surface p-6 space-y-5">
                    <button
                        type="button"
                        onClick={handleGoogleAuth}
                        disabled={googleLoading}
                        className="btn-secondary w-full !py-2.5"
                    >
                        {googleLoading ? <Loader2 size={18} className="animate-spin" /> : <FcGoogle size={18} />}
                        Continue with Google
                    </button>

                    <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="h-px flex-1 bg-gray-200 dark:bg-white/10" /> or with email <span className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
                    </div>

                    <form onSubmit={handleSubmit} noValidate className="space-y-4">
                        {!isLogin && (
                            <div>
                                <label htmlFor="auth-name" className="label">Name</label>
                                <input id="auth-name" type="text" autoComplete="name" value={formData.name} onChange={(e) => handleChange('name', e.target.value)} className="input" />
                                {err('name')}
                            </div>
                        )}

                        <div>
                            <label htmlFor="auth-email" className="label">Email</label>
                            <input id="auth-email" type="email" autoComplete="email" value={formData.email} onChange={(e) => handleChange('email', e.target.value)} className="input" placeholder="you@example.com" />
                            {err('email')}
                        </div>

                        <div>
                            <label htmlFor="auth-password" className="label">Password</label>
                            <div className="relative">
                                <input
                                    id="auth-password"
                                    type={showPassword ? "text" : "password"}
                                    autoComplete={isLogin ? "current-password" : "new-password"}
                                    value={formData.password}
                                    onChange={(e) => handleChange('password', e.target.value)}
                                    className="input !pr-10"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                                >
                                    {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                                </button>
                            </div>
                            {err('password')}
                        </div>

                        {!isLogin && (
                            <>
                                {select('Program', 'program', programs.map((p) => p.name))}
                                {select('Branch', 'branch', branches.map((b) => b.name), !formData.program)}
                                {select('Semester', 'semester', semesterOptions, !formData.branch)}
                            </>
                        )}

                        <button type="submit" disabled={loading} className="btn-primary w-full !py-2.5">
                            {loading && <Loader2 size={16} className="animate-spin" />}
                            {isLogin ? 'Log in' : 'Create account'}
                        </button>
                    </form>
                </div>

                <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-400">
                    {isLogin ? "New here?" : "Already have an account?"}{' '}
                    <button type="button" onClick={() => setIsLogin(!isLogin)} className="font-medium text-indigo-700 dark:text-indigo-300 hover:underline">
                        {isLogin ? 'Create an account' : 'Log in'}
                    </button>
                </p>
            </div>
        </div>
    );
};

export default AuthPage;
