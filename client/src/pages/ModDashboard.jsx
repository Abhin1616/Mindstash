import React from "react";
import { useNavigate } from "react-router-dom";
import { ShieldAlert, Users2 } from "lucide-react";
import { motion } from "framer-motion";

const ModDashboard = () => {
    const navigate = useNavigate();

    const moderationSections = [
        {
            header: "Content Moderation",
            cards: [
                {
                    title: "Reports",
                    description: "Review and moderate reported materials.",
                    icon: (
                        <ShieldAlert className="w-5 h-5 text-gray-700 dark:text-gray-200" />
                    ),
                    path: "/report-moderation",
                },
            ],
        },
        {
            header: "User Moderation",
            cards: [
                {
                    title: "Users",
                    description: "Manage user bans and violations.",
                    icon: (
                        <Users2 className="w-5 h-5 text-gray-700 dark:text-gray-200" />
                    ),
                    path: "/user-moderation",
                },
            ],
        },
    ];

    return (
        <div className="pt-8">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-2xl font-semibold mb-8">
                    Moderation
                </h1>

                <div className="grid gap-10 md:grid-cols-2">
                    {moderationSections.map((section, i) => (
                        <div key={i}>
                            <h2 className="eyebrow mb-3">
                                {section.header}
                            </h2>
                            <div className="grid gap-3">
                                {section.cards.map((card, idx) => (
                                    <motion.div
                                        key={idx}
                                                                                onClick={() => navigate(card.path)}
                                        className={`group cursor-pointer surface p-4 hover:border-gray-300 dark:hover:border-white/20 transition-colors`}
                                    >
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="p-2 bg-gray-100 dark:bg-white/10 rounded-md">
                                                {card.icon}
                                            </div>
                                            <h3 className="font-semibold">
                                                {card.title}
                                            </h3>
                                        </div>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            {card.description}
                                        </p>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ModDashboard;
