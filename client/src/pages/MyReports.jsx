import EmptyState from '../components/EmptyState';
import React, { useEffect, useState } from "react";
import { AlertTriangle, Flag } from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import api from "../config/api";
dayjs.extend(relativeTime);

const MyReports = () => {
    const [reports, setReports] = useState([]);
    const [rules, setRules] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [rulesRes, reportsRes] = await Promise.all([
                    api.get("/rules").catch(() => ({ data: [] })),
                    api.get("/reports/myreports", { withCredentials: true })
                ]);
                setRules(rulesRes.data);
                setReports(reportsRes.data);
            } catch (err) {
                console.error("Failed to fetch reports or rules", err);
            } finally {
                setLoading(false);
            }
        };

        fetchAll();
    }, []);

    const getBrokenRuleDetails = (brokenRuleIds) => {
        return rules.filter(rule => (brokenRuleIds || []).includes(rule.id));
    };

    if (loading) {
        return <div className="max-w-3xl mx-auto pt-8 space-y-3"><div className="skeleton h-8 w-40" />{[0,1,2].map((i) => <div key={i} className="skeleton h-28 w-full" />)}</div>;
    }

    if (reports.length === 0) {
        return <EmptyState icon={Flag} title="No reports yet">When you report a note, you can follow what happened to it here.</EmptyState>;
    }

    return (
        <div className="max-w-3xl mx-auto pt-8">
            <PageHeader title="My reports" subtitle="Notes you flagged, and what the moderators decided." />
            <div className="space-y-3">
                {reports.map((report) => {
                    const brokenRules = getBrokenRuleDetails(report.brokenRules);
                    return (
                        <article key={report._id} className="surface p-4 sm:p-5">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="font-semibold truncate">{report.materialTitle}</h2>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                        Reported {dayjs(report.createdAt).fromNow()}
                                        {report.isMaterialDeleted && <span className="inline-flex items-center gap-1 ml-2"><AlertTriangle size={12} /> Note removed</span>}
                                    </p>
                                </div>
                                <StatusBadge status={report.status} />
                            </div>

                            <blockquote className="mt-3 border-l-2 border-gray-300 dark:border-white/20 pl-3 text-sm">{report.reason}</blockquote>

                            {brokenRules.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {brokenRules.map((rule) => <span key={rule.id} className="tag" title={rule.description}>{rule.title}</span>)}
                                </div>
                            )}

                            {report.moderatorComment && report.moderatorComment.trim() !== "" && (
                                <div className="mt-4 rounded-lg bg-gray-50 dark:bg-white/5 p-3">
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{report.status === "resolved" ? "Update" : "Moderator's reply"}</p>
                                    <p className="mt-1 text-sm whitespace-pre-line">{report.moderatorComment}</p>
                                </div>
                            )}
                        </article>
                    );
                })}
            </div>
        </div>
    );
};

export default MyReports;
