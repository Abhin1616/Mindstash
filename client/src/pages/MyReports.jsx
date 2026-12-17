import EmptyState from '../components/EmptyState';
import React, { useEffect, useState } from "react";
import { AlertTriangle, Flag } from "lucide-react";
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
                    api.get("/rules"),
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
        return rules.filter(rule => brokenRuleIds.includes(rule.id));
    };

    if (loading) {
        return <div className="max-w-3xl mx-auto pt-8 space-y-3"><div className="skeleton h-8 w-40" />{[0,1,2].map((i) => <div key={i} className="skeleton h-28 w-full" />)}</div>;
    }

    if (reports.length === 0) {
        return <EmptyState icon={Flag} title="No reports yet">When you report a note, you can follow what happened to it here.</EmptyState>;
    }

    return (
        <div className="max-w-3xl mx-auto pt-8">
            <h1 className="text-2xl font-semibold mb-5">My reports</h1>
            <div className="space-y-3">
                {reports.map((report) => {
                    const brokenRules = getBrokenRuleDetails(report.brokenRules);
                    return (
                        <div
                            key={report._id}
                            className="surface p-4 sm:p-5"
                        >
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-semibold">
                                    {report.materialTitle}
                                </h3>
                                <span
                                    className={`text-xs font-medium capitalize px-2 py-0.5 rounded ${report.status === "pending"
                                        ? "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                                        : report.status === "accepted"
                                            ? "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300"
                                            : "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-300"
                                        }`}
                                >
                                    {report.status}
                                </span>
                            </div>

                            {report.isMaterialDeleted && (
                                <div className="flex items-center text-sm text-red-600 dark:text-red-400 mb-2">
                                    <AlertTriangle className="h-4 w-4 mr-1" />
                                    This material has been deleted.
                                </div>
                            )}

                            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                                Reported {dayjs(report.createdAt).fromNow()}
                            </div>

                            <div className="mb-2">
                                <p className="eyebrow !normal-case !tracking-normal text-sm">Reason</p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">{report.reason}</p>
                            </div>

                            {brokenRules.length > 0 && (
                                <div className="mt-2">
                                    <p className="eyebrow !normal-case !tracking-normal text-sm mb-1">Rules broken</p>
                                    <ul className="list-disc list-inside space-y-1">
                                        {brokenRules.map((rule) => (
                                            <li key={rule.id} className="text-sm text-gray-600 dark:text-gray-400">
                                                <span className="font-semibold">{rule.title}</span>: {rule.description}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {report.moderatorComment && report.moderatorComment.trim() !== "" && (
                                <div className="mt-3">
                                    <p className="eyebrow !normal-case !tracking-normal text-sm mb-1">Moderator comment</p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-line">{report.moderatorComment}</p>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default MyReports;
