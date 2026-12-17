import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { Bell } from 'lucide-react';
import React, { useEffect, useRef } from "react";
import api from '../config/api.js';
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
dayjs.extend(relativeTime);

const MyNotifications = ({ notifications, setNotifications }) => {
    // Remember which items were unread when the page opened, so the "New" group doesn't vanish instantly.
    const unreadOnOpen = useRef(new Set((notifications || []).filter((n) => !n.seen).map((n) => n._id)));

    useEffect(() => {
        api.patch("/notifications/mark-all-seen", {}, { withCredentials: true })
            .then(() => setNotifications((prev) => prev.map((n) => ({ ...n, seen: true }))))
            .catch((err) => console.error("Failed to mark notifications as seen", err));
    }, []);

    if (!notifications || notifications.length === 0) {
        return <EmptyState icon={Bell} title="You're all caught up">Updates about your uploads and reports will show up here.</EmptyState>;
    }

    const fresh = notifications.filter((n) => unreadOnOpen.current.has(n._id));
    const earlier = notifications.filter((n) => !unreadOnOpen.current.has(n._id));

    const group = (title, list) => list.length > 0 && (
        <section className="mb-6">
            <h2 className="eyebrow mb-2">{title}</h2>
            <ul className="surface divide-y divide-gray-200 dark:divide-white/10">
                {list.map((n) => (
                    <li key={n._id} className="flex gap-3 p-4">
                        <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${unreadOnOpen.current.has(n._id) ? "bg-indigo-600" : "bg-transparent"}`} />
                        <div>
                            <p className="text-sm leading-relaxed">{n.message}</p>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{dayjs(n.createdAt).fromNow()}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );

    return (
        <div className="max-w-3xl mx-auto pt-8">
            <PageHeader title="Notifications" />
            {group("New", fresh)}
            {group("Earlier", earlier)}
        </div>
    );
};

export default MyNotifications;
