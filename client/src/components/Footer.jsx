import { Link } from "react-router-dom";

export default function Footer() {
    return (
        <footer className="border-t border-gray-200 dark:border-white/10 mt-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-gray-600 dark:text-gray-400">
                <p><span className="font-medium text-gray-900 dark:text-gray-100">MindStash</span> · Notes shared by students. Please read the <Link to="/community-guidelines" className="underline underline-offset-4">community guidelines</Link> before uploading.</p>
                <span className="flex items-center gap-5"><Link to="/about" className="hover:text-gray-900 dark:hover:text-white">About</Link><a href="https://github.com/Abhin1616/Mindstash" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-gray-900 dark:hover:text-white">Source on GitHub</a></span>
            </div>
        </footer>
    );
}
