import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import api from "../config/api";
import Logo from "./Logo";

const POLL_MS = 4000;
const SLOW_AFTER_S = 90;
const CONTACT_EMAIL = "abhinraj2003@gmail.com";

// Shown instead of the app while the backend is asleep or unreachable. The free hosting plan
// stops the server after a while without traffic, and starting it again takes up to a minute.
// Polls /health and calls onReady as soon as the server and database answer.
// quiet: only the logo and a spinner, no polling. Used while the normal startup request is still in flight;
// the message then fades in by itself when quiet turns off.
export default function ServerWaking({ onReady, quiet = false }) {
    const [seconds, setSeconds] = useState(0);
    const [attempt, setAttempt] = useState(0);
    const startedAt = useRef(Date.now());
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;

    useEffect(() => {
        const tick = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
        return () => clearInterval(tick);
    }, []);

    useEffect(() => {
        if (quiet) return undefined;
        let live = true;
        let timer;
        const check = async () => {
            try {
                await api.get("/health", { timeout: 10000 });
                if (live) onReady();
            } catch {
                if (live) timer = setTimeout(check, POLL_MS);
            }
        };
        check();
        return () => { live = false; clearTimeout(timer); };
    }, [onReady, attempt, quiet]);

    const slow = seconds >= SLOW_AFTER_S;

    return (
        <div className="min-h-screen grid place-items-center px-4 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
            <div className="surface w-full max-w-md p-6 sm:p-8 text-center" role="status" aria-live="polite">
                <Logo className="text-lg justify-center" />
                <div className={`overflow-hidden transition-all duration-500 ease-out ${quiet ? "max-h-0 opacity-0" : "max-h-72 opacity-100"}`}>
                    {offline ? (
                        <>
                            <h1 className="mt-6 text-xl font-semibold">You are offline</h1>
                            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Check your internet connection. MindStash will continue by itself once you are back online.</p>
                        </>
                    ) : (
                        <>
                            <h1 className="mt-6 text-xl font-semibold">Starting the server</h1>
                            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                                MindStash runs on a free hosting plan, so the server sleeps when nobody has used it for a while.
                                It is waking up now. This usually takes 30 to 60 seconds, and this page will continue on its own.
                            </p>
                        </>
                    )}
                </div>
                <p className="mt-5 inline-flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Loader2 size={15} className="animate-spin" /> {!quiet && `Waiting ${seconds}s`}
                </p>
                {slow && !offline && (
                    <div className="mt-5 rounded-lg bg-gray-50 dark:bg-white/5 p-3 text-sm text-left">
                        <p>This is taking longer than usual. The hosting service may be having trouble.</p>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">
                            Still not working? Email me at{" "}
                            <a className="underline text-indigo-700 dark:text-indigo-300" href={`mailto:${CONTACT_EMAIL}?subject=MindStash%20is%20not%20loading`}>{CONTACT_EMAIL}</a>
                            {" "}and I will look into it.
                        </p>
                        <button type="button" className="btn-secondary mt-3" onClick={() => { startedAt.current = Date.now(); setSeconds(0); setAttempt((a) => a + 1); }}>Try again</button>
                    </div>
                )}
            </div>
        </div>
    );
}
