import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, Users2, ChevronRight } from "lucide-react";
import api from "../config/api";
import PageHeader from "../components/PageHeader";

const ModDashboard = () => {
    const [summary, setSummary] = useState(null);

    useEffect(() => {
        api.get("/moderation/summary").then((r) => setSummary(r.data)).catch(() => { });
    }, []);

    const sections = [
        {
            header: "Content",
            title: "Reports",
            description: "Review notes that students have flagged.",
            icon: ShieldAlert,
            path: "/report-moderation",
            badge: summary?.pendingReports > 0 ? `${summary.pendingReports} pending` : null,
        },
        {
            header: "People",
            title: "Users",
            description: "Search accounts, and manage bans.",
            icon: Users2,
            path: "/user-moderation",
            badge: summary?.bannedUsers > 0 ? `${summary.bannedUsers} banned` : null,
        },
    ];

    return (
        <div className="max-w-4xl mx-auto pt-8">
            <PageHeader title="Moderation" subtitle="Keep MindStash useful and safe." />
            <div className="grid gap-4 md:grid-cols-2">
                {sections.map(({ header, title, description, icon: Icon, path, badge }) => (
                    <Link key={path} to={path} className="group surface p-5 hover:border-gray-300 dark:hover:border-white/20 transition-colors block focus-visible:outline-2">
                        <p className="eyebrow mb-3">{header}</p>
                        <div className="flex items-center gap-3">
                            <span className="p-2 bg-gray-100 dark:bg-white/10 rounded-md"><Icon className="w-5 h-5 text-gray-700 dark:text-gray-200" /></span>
                            <h2 className="font-semibold">{title}</h2>
                            {badge && <span className="tag">{badge}</span>}
                            <ChevronRight size={18} className="ml-auto text-gray-400 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{description}</p>
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default ModDashboard;
