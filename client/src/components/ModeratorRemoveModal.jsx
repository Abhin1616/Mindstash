import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from '../utils/toast';
import api from '../config/api';

const ModeratorRemoveModal = ({ materialId, onClose, onRemoved }) => {
    const [availableRules, setAvailableRules] = useState([]);
    const [brokenRules, setBrokenRules] = useState([]);
    const [fieldError, setFieldError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchRules = async () => {
            try {
                const res = await api.get('/rules');
                setAvailableRules(res.data || []);
            } catch {
                toast.error('Could not load the rules. Please try again.');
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

    const handleSubmit = async () => {
        if (brokenRules.length === 0) {
            setFieldError('Select at least one broken rule');
            return;
        }

        setLoading(true);
        try {
            await api.delete(`/materials/${materialId}/mod`, {
                data: { brokenRules },
                withCredentials: true,
            });
            toast.success('Note removed');
            onRemoved(materialId);
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Could not remove this note. Please try again.');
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
                    Remove Material
                </h2>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Select the rules this material violates:
                </p>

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

                {fieldError && (
                    <p className="text-sm text-red-500 mt-2">{fieldError}</p>
                )}

                <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full mt-6 py-2 px-4 rounded-lg bg-red-600 text-white hover:bg-red-700 transition disabled:opacity-50"
                >
                    {loading ? 'Removing...' : 'Remove Material'}
                </button>
            </div>
        </motion.div>
    );
};

export default ModeratorRemoveModal;
