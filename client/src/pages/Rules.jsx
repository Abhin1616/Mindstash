import React, { useEffect, useState } from "react";
import api from "../config/api.js";

const Rules = () => {
    const [rules, setRules] = useState(null);

    useEffect(() => {
        document.title = "Community guidelines – MindStash";
        api.get("/rules", { withCredentials: true })
            .then((res) => setRules(Array.isArray(res.data) ? res.data : []))
            .catch(() => setRules([]));
    }, []);

    return (
        <div className="max-w-3xl mx-auto pt-10">
            <h1 className="text-3xl font-semibold">Community guidelines</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
                MindStash only works if people can trust what they find. These rules keep it useful and respectful.
            </p>

            <ol className="mt-8 divide-y divide-gray-200 dark:divide-white/10 border-y border-gray-200 dark:border-white/10">
                {rules === null && [0, 1, 2, 3].map((i) => (
                    <li key={i} className="py-5"><div className="skeleton h-4 w-1/3 mb-2" /><div className="skeleton h-3 w-3/4" /></li>
                ))}
                {rules?.length === 0 && <li className="py-8 text-gray-500">The rules couldn't be loaded right now.</li>}
                {rules?.map((rule, i) => (
                    <li key={rule.id ?? i} className="flex gap-4 py-5">
                        <span className="font-mono text-sm text-gray-400 pt-0.5 w-6 shrink-0">{String(i + 1).padStart(2, "0")}</span>
                        <div>
                            <h2 className="font-medium">{rule.title}</h2>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{rule.description}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    );
};

export default Rules;
