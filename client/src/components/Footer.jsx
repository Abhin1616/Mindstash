import { Link } from "react-router-dom";
import { Github } from "lucide-react";

export default function Footer() {
    return (
        <footer className="border-t border-zinc-200 dark:border-white/10 mt-8">
            <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                <p>© {new Date().getFullYear()} MindStash. Notes are shared by students; please follow the <Link to="/community-guidelines" className="underline hover:text-indigo-600">community guidelines</Link>.</p>
                <a href="https://github.com/Abhin1616/Mindstash" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-indigo-600">
                    <Github size={14} /> Source on GitHub
                </a>
            </div>
        </footer>
    );
}
