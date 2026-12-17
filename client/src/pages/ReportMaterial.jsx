import React, { useEffect, useState } from 'react';
import api from '../config/api.js';
import { X } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const ReportMaterial = ({ materialId, onClose }) => {
    const [reason, setReason] = useState('');
    const navigate = useNavigate();
    const [brokenRules, setBrokenRules] = useState([]);
    const [availableRules, setAvailableRules] = useState([]);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loadingRules, setLoadingRules] = useState(true);

    useEffect(() => {
        const fetchRules = async () => {
            try {
                const res = await api.get('/rules');
                setAvailableRules(res.data || []);
            } catch (err) {
                console.error('Failed to fetch rules:', err);
                setAvailableRules([]);
            } finally {
                setLoadingRules(false);
            }
        };
        fetchRules();
    }, []);

    const toggleRule = (ruleId) => {
        setBrokenRules((prev) =>
            prev.includes(ruleId)
                ? prev.filter((r) => r !== ruleId)
                : [...prev, ruleId]
        );
    };

    const validate = () => {
        const errors = {};
        const trimmed = reason.trim();

        if (!trimmed) {
            errors.reason = 'Reason is required';
        } else if (trimmed.length > 200) {
            errors.reason = 'Reason must be under 200 characters';
        }

        if (brokenRules.length === 0) {
            errors.brokenRules = 'Select at least one broken rule';
        }

        return errors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess(false);
        const validationErrors = validate();
        setFieldErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        setLoading(true);
        try {
            const res = await api.post('/reports', {
                materialId,
                reason: reason.trim(),
                brokenRules,
            }, { withCredentials: true });

            if (res.status === 201) {
                setSuccess(true);
                setReason('');
                setBrokenRules([]);
                setFieldErrors({});
                navigate('/reports', { replace: true });
                toast.success("Report added sucessfully!")
            }
        } catch (err) {
            if (err.response?.data?.error === "You have already reported this material.") {
                toast.error("You have already reported this material")
                onClose()
            }
            const msg = err.response?.data?.error || 'Something went wrong';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            <div className="surface !shadow-xl w-full max-w-md p-6 relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-1 rounded text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                    <X className="w-5 h-5" />
                </button>

                <h2 className="text-lg font-semibold mb-4">
                    Report Material
                </h2>

                {success && (
                    <div className="bg-green-50 text-green-800 px-3 py-2 rounded-md mb-4 text-sm dark:bg-green-500/10 dark:text-green-300">
                        Report submitted successfully.
                    </div>
                )}

                {error && (
                    <div className="bg-red-50 text-red-800 px-3 py-2 rounded-md mb-4 text-sm dark:bg-red-500/10 dark:text-red-300">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="reason"
                            className="label"
                        >
                            Reason
                        </label>
                        <textarea
                            id="reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="input h-28 resize-none"
                            placeholder="Explain what's wrong with this material..."
                        />
                        {fieldErrors.reason && (
                            <p className="text-sm text-red-500 mt-1">{fieldErrors.reason}</p>
                        )}
                    </div>

                    <div>
                        <h3 className="label">
                            Select Broken Rules
                        </h3>
                        {loadingRules ? (
                            <p className="text-gray-500 dark:text-gray-400 text-sm">Loading rules...</p>
                        ) : availableRules.length === 0 ? (
                            <p className="text-gray-500 dark:text-gray-400 text-sm">No rules found.</p>
                        ) : (
                            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                {availableRules.map((rule) => (
                                    <label
                                        key={rule.id}
                                        className="flex items-start gap-2.5 border border-gray-200 dark:border-white/10 p-2.5 rounded-md hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={brokenRules.includes(rule.id)}
                                            onChange={() => toggleRule(rule.id)}
                                            className="mt-1"
                                        />
                                        <div>
                                            <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
                                                {rule.title}
                                            </p>
                                            <p className="text-xs text-gray-600 dark:text-gray-400">
                                                {rule.description}
                                            </p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                        {fieldErrors.brokenRules && (
                            <p className="text-sm text-red-500 mt-1">{fieldErrors.brokenRules}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn w-full bg-red-600 text-white hover:bg-red-700"
                    >
                        {loading ? 'Submitting...' : 'Submit Report'}
                    </button>
                </form>
            </div>
        </motion.div>
    );
};

export default ReportMaterial;
