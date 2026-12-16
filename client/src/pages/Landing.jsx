import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Upload, Search, Sparkles, ShieldCheck, ThumbsUp, Layers, ArrowRight, GraduationCap } from "lucide-react";

const features = [
    { icon: Layers, title: "Organised like your syllabus", text: "Every note is filed by Program, Branch and Semester, so you find what you need in seconds, not scrolling through group chats." },
    { icon: Sparkles, title: "AI that reads your notes", text: "Attach any PDF or image and get a revision summary, a practice quiz or flashcards. Ask follow-up questions about it." },
    { icon: ThumbsUp, title: "Best notes rise to the top", text: "Students upvote what actually helped. Sort by top-rated to skip the noise." },
    { icon: ShieldCheck, title: "Moderated and safe", text: "Reporting, moderator review and bans keep spam and low-quality uploads out." },
];

const steps = [
    { icon: Search, title: "Find", text: "Filter by program, branch and semester, or search by keyword." },
    { icon: Sparkles, title: "Study", text: "Preview the file, then let AI summarize it or quiz you." },
    { icon: Upload, title: "Share", text: "Upload your own notes and help the next batch." },
];

const fade = (i = 0) => ({
    initial: { opacity: 0, y: 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-60px" },
    transition: { duration: 0.45, delay: i * 0.08, ease: "easeOut" },
});

export default function Landing() {
    return (
        <div className="-mx-2 sm:-mx-4 md:-mx-6 lg:-mx-8 -mt-0">
            {/* Hero */}
            <section className="relative overflow-hidden">
                <div aria-hidden className="absolute inset-0 -z-10">
                    <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-indigo-500/20 blur-3xl" />
                    <div className="absolute top-40 right-0 w-[400px] h-[300px] rounded-full bg-violet-500/10 blur-3xl" />
                </div>
                <div className="max-w-5xl mx-auto px-4 pt-16 pb-20 sm:pt-24 sm:pb-28 text-center">
                    <motion.span {...fade()} className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
                        <GraduationCap size={14} /> Built for KTU, easy to fork for any university
                    </motion.span>
                    <motion.h1 {...fade(1)} className="mt-6 text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.05]">
                        Study notes, <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">shared by students</span>, understood by AI.
                    </motion.h1>
                    <motion.p {...fade(2)} className="mt-6 text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
                        Find the right notes for your semester, then turn any PDF into a summary, a quiz or flashcards. Free, and made by students for students.
                    </motion.p>
                    <motion.div {...fade(3)} className="mt-9 flex flex-col sm:flex-row gap-3 justify-center">
                        <Link to="/browse" className="btn-primary px-6 py-3 text-base">Browse notes <ArrowRight size={18} /></Link>
                        <Link to="/auth" className="btn-secondary px-6 py-3 text-base">Create free account</Link>
                    </motion.div>

                    {/* Product preview */}
                    <motion.div {...fade(4)} className="mt-14 mx-auto max-w-2xl text-left surface shadow-2xl shadow-indigo-500/10 p-4 sm:p-5">
                        <div className="flex items-center gap-2 mb-3">
                            <span className="w-2.5 h-2.5 rounded-full bg-red-400" /><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                            <span className="ml-2 text-xs text-zinc-500">AI Study Assistant</span>
                        </div>
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-end"><div className="bg-indigo-600 text-white rounded-2xl rounded-br-md px-4 py-2">Summarize this material</div></div>
                            <div className="bg-zinc-100 dark:bg-zinc-800 rounded-2xl rounded-bl-md px-4 py-3 space-y-1.5">
                                <p className="font-semibold">Module 3 · Process Scheduling</p>
                                <ul className="list-disc pl-5 text-zinc-600 dark:text-zinc-300 space-y-0.5">
                                    <li>FCFS, SJF, Round Robin and Priority compared</li>
                                    <li>Gantt chart method for waiting and turnaround time</li>
                                    <li>Likely 7-mark question: compare RR and SJF</li>
                                </ul>
                            </div>
                        </div>
                        <p className="mt-3 text-[11px] text-zinc-400">Illustrative example of the assistant's output.</p>
                    </motion.div>
                </div>
            </section>

            {/* Features */}
            <section className="max-w-6xl mx-auto px-4 py-16">
                <motion.h2 {...fade()} className="text-2xl sm:text-3xl font-bold text-center">Everything you need to revise faster</motion.h2>
                <div className="mt-10 grid sm:grid-cols-2 gap-5">
                    {features.map(({ icon: Icon, title, text }, i) => (
                        <motion.div key={title} {...fade(i)} className="surface p-6 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition">
                            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4"><Icon size={20} /></div>
                            <h3 className="font-semibold text-lg">{title}</h3>
                            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{text}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* How it works */}
            <section className="max-w-5xl mx-auto px-4 py-16">
                <motion.h2 {...fade()} className="text-2xl sm:text-3xl font-bold text-center">How it works</motion.h2>
                <div className="mt-10 grid sm:grid-cols-3 gap-6">
                    {steps.map(({ icon: Icon, title, text }, i) => (
                        <motion.div key={title} {...fade(i)} className="text-center">
                            <div className="mx-auto w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20"><Icon size={22} /></div>
                            <h3 className="mt-4 font-semibold">{i + 1}. {title}</h3>
                            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{text}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* CTA */}
            <section className="max-w-4xl mx-auto px-4 pb-20">
                <motion.div {...fade()} className="rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-center px-6 py-12 shadow-xl shadow-indigo-600/20">
                    <h2 className="text-2xl sm:text-3xl font-bold">Got good notes? Help the next batch.</h2>
                    <p className="mt-2 text-indigo-100">Upload a PDF or photo in under a minute.</p>
                    <Link to="/auth" className="mt-6 inline-flex items-center gap-2 bg-white text-indigo-700 font-medium px-6 py-3 rounded-xl hover:bg-indigo-50 transition active:scale-[0.98]">Get started <ArrowRight size={18} /></Link>
                </motion.div>
            </section>
        </div>
    );
}
