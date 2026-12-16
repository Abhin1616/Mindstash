import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Flag, ThumbsUp, Trash2, ChevronDown, ChevronUp, Sparkles, FileText, Image as ImageIcon } from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import getDownloadUrl from '../utils/getDownloadUrl';
dayjs.extend(relativeTime);

const MaterialCard = ({
    material,
    currentUserId,
    onDelete,
    onUpvote,
    setPreviewMaterial,
    confirmingDeleteId,
    setConfirmingDeleteId,
    isDeleting,
    onReport,
    role,
    setModRemoveMaterialId,
    setBanUser
}) => {
    const {
        title,
        description,
        fileUrl,
        fileType,
        program,
        branch,
        semester,
        createdAt,
        uploadedBy,
        upvotes = [],
        _id,
    } = material;
    const isConfirming = confirmingDeleteId === _id;
    const isUploader = currentUserId === uploadedBy._id;
    const hasUpvoted = upvotes.includes(currentUserId);
    const [isLocked, setIsLocked] = useState(false);
    const [showEmail, setShowEmail] = useState(false);
    const toggleEmail = () => {
        setShowEmail((prev) => !prev);
    };
    const formatNumber = (num) => {
        if (num >= 1_000_000) return (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
        if (num >= 1_000) return (num / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
        return num.toString();
    };

    const download = () => {
        const downloadUrl = getDownloadUrl(program, branch, semester, fileUrl);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = '';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const quiet = 'inline-flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-40 transition-colors';

    return (
        <motion.article
            className="relative flex gap-4 sm:gap-6 py-6 border-b border-gray-300/70 dark:border-white/10 group"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            viewport={{ once: true }}
        >
            {/* Upvote column */}
            <button
                onClick={() => {
                    if (!isLocked && !isDeleting) {
                        setIsLocked(true);
                        onUpvote(_id);
                        setTimeout(() => setIsLocked(false), 500);
                    }
                }}
                disabled={!currentUserId || isDeleting || isLocked}
                title={currentUserId ? (hasUpvoted ? 'Remove upvote' : 'This helped me') : 'Log in to upvote'}
                aria-pressed={hasUpvoted}
                className={`shrink-0 self-start w-12 py-2 rounded-lg border flex flex-col items-center gap-0.5 text-sm font-medium transition-colors ${hasUpvoted
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'border-gray-300 dark:border-white/15 text-gray-600 dark:text-gray-300 hover:border-indigo-600 hover:text-indigo-700 dark:hover:text-indigo-300'
                    } disabled:opacity-60 disabled:cursor-not-allowed`}
            >
                <ThumbsUp size={16} />
                <span className="tabular-nums">{formatNumber(upvotes.length)}</span>
            </button>

            <div className="min-w-0 flex-1">
                {/* Meta line */}
                <p className="eyebrow mb-1.5 flex flex-wrap items-center gap-x-2">
                    <span>{program} · {branch} · Sem {semester}</span>
                    <span className="text-gray-400">/</span>
                    <span className="inline-flex items-center gap-1">
                        {fileType === 'image' ? <ImageIcon size={12} /> : <FileText size={12} />}
                        {fileType || 'file'}
                    </span>
                </p>

                {/* Title */}
                <h3 className="text-xl sm:text-2xl font-semibold leading-snug break-words">
                    <button
                        onClick={() => setPreviewMaterial(material)}
                        disabled={isDeleting}
                        className="text-left hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                    >
                        {title}
                    </button>
                </h3>

                {/* Description */}
                <p className="mt-1.5 text-[15px] text-gray-700 dark:text-gray-300 leading-relaxed break-words line-clamp-3">
                    {description}
                </p>

                {/* Uploader & time */}
                <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    {role === "moderator" && !isUploader ? (
                        <button
                            onClick={toggleEmail}
                            className="inline-flex items-center font-medium text-indigo-700 dark:text-indigo-300 hover:underline"
                            title="Click to show/hide email"
                        >
                            {uploadedBy?.name || "Anonymous"}
                            {showEmail ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
                        </button>
                    ) : (
                        <span className="font-medium text-gray-800 dark:text-gray-200">{uploadedBy?.name || "Anonymous"}</span>
                    )}
                    {" "}· {dayjs(createdAt).fromNow()}
                    {role === "moderator" && showEmail && uploadedBy?.email && (
                        <div className="text-xs mt-1 flex flex-col sm:flex-row sm:items-center gap-1">
                            <span className="text-indigo-700 dark:text-indigo-300">{uploadedBy.email}</span>
                            <button
                                onClick={() => setBanUser({ id: uploadedBy?._id, name: uploadedBy?.name, email: uploadedBy?.email })}
                                className="text-red-600 dark:text-red-400 border border-red-500 dark:border-red-400 hover:bg-red-100 dark:hover:bg-red-800 px-2 py-0.5 rounded-md text-xs transition-all"
                            >
                                Ban User
                            </button>
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button onClick={() => setPreviewMaterial(material)} disabled={isDeleting} className="btn-primary !px-3.5 !py-1.5">
                        <ArrowUpRight size={15} /> Preview
                    </button>
                    <button onClick={download} disabled={isDeleting} className={quiet}>
                        <Download size={15} /> Download
                    </button>
                    {currentUserId && (
                        <Link
                            to={`/chat?material=${_id}&title=${encodeURIComponent(title)}`}
                            className={quiet}
                            title="Summarize this, or quiz yourself on it"
                        >
                            <Sparkles size={15} /> Ask AI
                        </Link>
                    )}
                    {!isUploader && role !== 'moderator' && (
                        <button onClick={onReport} disabled={!currentUserId || isDeleting} className={`${quiet} hover:!text-red-600`}>
                            <Flag size={15} /> Report
                        </button>
                    )}
                    {role === 'moderator' && !isUploader && (
                        <button onClick={() => setModRemoveMaterialId(_id)} disabled={isDeleting} className="btn-danger !px-3 !py-1.5">
                            <Trash2 size={15} /> Remove
                        </button>
                    )}
                    {isUploader && (
                        <button onClick={() => setConfirmingDeleteId(_id)} disabled={isDeleting} className={`${quiet} hover:!text-red-600`}>
                            <Trash2 size={15} /> Delete
                        </button>
                    )}
                </div>
            </div>

            {/* Confirm delete */}
            {isConfirming && !isDeleting && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#f7f3ea]/90 dark:bg-gray-950/90 backdrop-blur-sm">
                    <div className="surface p-4 w-72 shadow-lg">
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                            Delete this material? This can't be undone.
                        </p>
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setConfirmingDeleteId(null)} className="btn-secondary !py-1.5">Cancel</button>
                            <button
                                onClick={() => { setConfirmingDeleteId(null); onDelete(_id); }}
                                className="btn !py-1.5 bg-red-600 text-white hover:bg-red-700"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isDeleting && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#f7f3ea]/80 dark:bg-gray-950/80">
                    <p className="text-sm font-medium animate-pulse">Deleting…</p>
                </div>
            )}
        </motion.article>
    );
};

export default MaterialCard;
