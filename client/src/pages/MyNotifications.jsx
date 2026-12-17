import EmptyState from '../components/EmptyState';
import { Bell } from 'lucide-react';
import React, { useEffect } from "react";
import api from '../config/api.js';
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
dayjs.extend(relativeTime);

const MyNotifications = ({ notifications, setNotifications }) => {
    useEffect(() => {
        const markAllSeen = async () => {
            try {
                await api.patch(
                    "/notifications/mark-all-seen",
                    {},
                    { withCredentials: true }
                );
                setNotifications((prev) => prev.map((n) => ({ ...n, seen: true })));
            } catch (err) {
                console.error("Failed to mark notifications as seen", err);
            }
        };
        markAllSeen();
    }, []);

    if (!notifications || notifications.length === 0) {
        return <EmptyState icon={Bell} title="You're all caught up">Updates about your uploads and reports will show up here.</EmptyState>;
    }

    return (
        <div className="max-w-3xl mx-auto pt-8">
            <h1 className="text-2xl font-semibold mb-5">Notifications</h1>

            <div className="surface divide-y divide-gray-200 dark:divide-white/10">
                {notifications.map((notif) => (
                    <div
                        key={notif._id}
                        className="p-4"
                    >
                        <div className="flex justify-between items-start mb-1">
                            <p className="text-sm leading-relaxed">
                                {notif.message}
                            </p>
                            {!notif.seen && (
                                <span className="text-xs font-medium px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300 ml-3 shrink-0">
                                    New
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {dayjs(notif.createdAt).fromNow()}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MyNotifications;
