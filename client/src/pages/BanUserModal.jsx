import React, { useState } from "react";
import { X } from "lucide-react";
import { motion } from "framer-motion";
import api from "../config/api";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const BanUserModal = ({ user, onClose }) => {
    const [reason, setReason] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const handleBan = async (e) => {
        e.preventDefault();
        if (!reason.trim()) return setError("Reason is required");
        if (reason.trim().length < 10) {
            return setError("The reason must be at least 10 characters");
        }

        setLoading(true);
        try {
            const res = await api.post(
                `/ban-user/${user.id}`,
                { reason: reason.trim() },
                { withCredentials: true }
            );

            toast.success("User banned successfully");
            onClose({ success: true, reason: reason.trim(), id: user._id });
            navigate('/user-moderation', { replace: true })
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.error || "Failed to ban user");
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
                    Ban User
                </h2>

                <form onSubmit={handleBan} className="space-y-4">
                    <div>
                        <label className="label">
                            Name
                        </label>
                        <input
                            disabled
                            value={user.name}
                            className="input"
                        />
                    </div>

                    <div>
                        <label className="label">
                            Email
                        </label>
                        <input
                            disabled
                            value={user.email}
                            className="input"
                        />
                    </div>

                    <div>
                        <label className="label">
                            Reason for Ban
                        </label>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="input h-24 resize-none"
                            placeholder="Provide a clear reason for banning..."
                        />
                        {error && (
                            <p className="text-sm text-red-500 mt-1">{error}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn w-full bg-red-600 text-white hover:bg-red-700"
                    >
                        {loading ? "Banning..." : "Confirm Ban"}
                    </button>
                </form>
            </div>
        </motion.div>
    );
};

export default BanUserModal;
