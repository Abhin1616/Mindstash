import { Link } from "react-router-dom";

export default function Footer() {
    return (
        <footer className="border-t border-gray-300/70 dark:border-white/10 mt-8">
            <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-gray-600 dark:text-gray-400">
                <p><span className="font-serif text-base text-gray-900 dark:text-gray-100">mindstash.</span> Notes shared by students. Please read the <Link to="/community-guidelines" className="underline underline-offset-4">community guidelines</Link> before uploading.</p>
                <a href="https://github.com/Abhin1616/Mindstash" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-gray-900 dark:hover:text-white">Source on GitHub</a>
            </div>
        </footer>
    );
}
