import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import api from "../config/api";
import { parseStudy, studyToMarkdown } from "../utils/studyParse";

// One place for everything AI:
//  - chat threads (the AI Assistant page, plus the "Ask" tab of every note)
//  - generated summaries, quizzes and flashcards per note
//  - the daily quota
//
// Because this lives above the router, switching pages never loses a conversation,
// and a reply that arrives after you have navigated away still lands in the right thread.
// Threads are also saved in this browser (per account) so a refresh does not wipe them.

const AiContext = createContext(null);
export const useAi = () => {
    const ctx = useContext(AiContext);
    if (!ctx) throw new Error("useAi must be used inside <AiProvider>");
    return ctx;
};

export const MAIN_THREAD = "main";
export const noteThread = (materialId) => `note:${materialId}`;

const STORAGE_PREFIX = "mindstash:ai:v1:";
const MAX_MESSAGES = 30;
const MAX_THREADS = 6;
const EMPTY_THREAD = Object.freeze({ messages: [], attachment: null, loading: false });

const uid = () => (globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2));

// ---- persistence (localStorage, per account, best effort) ----
const readStored = (userId) => {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_PREFIX + userId) || "{}");
        const out = {};
        for (const [key, t] of Object.entries(raw.threads || {})) {
            if (!t || !Array.isArray(t.messages)) continue;
            out[key] = { messages: t.messages, attachment: t.attachment || null, loading: false, updatedAt: t.updatedAt || 0 };
        }
        return out;
    } catch {
        return {};
    }
};

const writeStored = (userId, threads) => {
    const keep = Object.entries(threads)
        .filter(([, t]) => t.messages.length > 0 || t.attachment)
        .sort(([, a], [, b]) => (b.updatedAt || 0) - (a.updatedAt || 0))
        .slice(0, MAX_THREADS);
    const payload = {};
    for (const [key, t] of keep) payload[key] = { messages: t.messages.slice(-MAX_MESSAGES), attachment: t.attachment, updatedAt: t.updatedAt };
    try {
        localStorage.setItem(STORAGE_PREFIX + userId, JSON.stringify({ threads: payload }));
    } catch {
        // Storage full or blocked: drop the oldest thread once and try again, otherwise give up quietly.
        try {
            const keys = Object.keys(payload);
            delete payload[keys[keys.length - 1]];
            localStorage.setItem(STORAGE_PREFIX + userId, JSON.stringify({ threads: payload }));
        } catch { /* not worth interrupting the student */ }
    }
};

// Call on logout so the next person on a shared computer cannot see the conversation.
export const clearAiStorage = () => {
    try {
        Object.keys(localStorage).filter((k) => k.startsWith(STORAGE_PREFIX)).forEach((k) => localStorage.removeItem(k));
    } catch { /* ignore */ }
};

// Unsent text survives page changes too (memory only, not saved to disk).
const drafts = new Map();
export const getDraft = (key) => drafts.get(key) || "";
export const setDraft = (key, value) => (value ? drafts.set(key, value) : drafts.delete(key));

export function AiProvider({ userId, children }) {
    const [threads, setThreads] = useState({});
    const [study, setStudy] = useState({});
    const [usage, setUsage] = useState(null);
    const [hydratedFor, setHydratedFor] = useState(null);

    const threadsRef = useRef(threads);
    threadsRef.current = threads;
    const generation = useRef({}); // bumped when a thread is reset, so a late reply is ignored

    // Load this account's saved threads and quota.
    useEffect(() => {
        if (!userId) {
            setThreads({}); setStudy({}); setUsage(null); setHydratedFor(null);
            generation.current = {};
            return;
        }
        setThreads(readStored(userId));
        setStudy({});
        setHydratedFor(userId);
        api.get("/ai-usage").then((r) => setUsage(r.data)).catch(() => { });
    }, [userId]);

    // Save threads shortly after they change.
    useEffect(() => {
        if (!userId || hydratedFor !== userId) return;
        const t = setTimeout(() => writeStored(userId, threads), 400);
        return () => clearTimeout(t);
    }, [threads, userId, hydratedFor]);

    const patchThread = useCallback((key, fn) => {
        setThreads((prev) => {
            const cur = prev[key] || EMPTY_THREAD;
            return { ...prev, [key]: { ...fn(cur), updatedAt: Date.now() } };
        });
    }, []);

    const applyUsage = useCallback((data) => {
        if (typeof data?.remaining === "number") setUsage((u) => ({ ...(u || {}), remaining: data.remaining }));
    }, []);

    // ---- chat ----
    const send = useCallback(async (key, { text = "", mode = "chat", materialId, materialTitle } = {}) => {
        const cur = threadsRef.current[key] || EMPTY_THREAD;
        if (cur.loading) return;
        const trimmed = text.trim();
        if (mode === "chat" && !trimmed) return;

        const gen = generation.current[key] || 0;
        const alive = () => (generation.current[key] || 0) === gen;
        // Error bubbles are not part of the conversation, so they are not sent back to the model.
        const history = cur.messages.filter((m) => !m.isError).map((m) => ({ role: m.role, text: m.text }));

        patchThread(key, (t) => ({
            ...t,
            loading: true,
            messages: [...t.messages, { id: uid(), role: "user", text: trimmed, material: materialTitle }].slice(-MAX_MESSAGES),
        }));

        try {
            const res = await api.post("/ask-ai", {
                message: mode === "chat" ? trimmed : "",
                mode,
                history,
                materialId,
            });
            applyUsage(res.data);
            if (!alive()) return;
            const reply = res.data?.reply ? studyToMarkdown(mode, res.data.reply) : "I couldn't come up with an answer.";
            patchThread(key, (t) => ({
                ...t,
                loading: false,
                messages: [...t.messages, { id: uid(), role: "ai", text: reply, cached: !!res.data?.cached }].slice(-MAX_MESSAGES),
            }));
        } catch (err) {
            applyUsage(err.response?.data);
            if (!alive()) return;
            const message = err.response?.data?.error || "Something went wrong while talking to the AI.";
            patchThread(key, (t) => ({
                ...t,
                loading: false,
                messages: [...t.messages, { id: uid(), role: "ai", text: message, isError: true }].slice(-MAX_MESSAGES),
            }));
        }
    }, [patchThread, applyUsage]);

    const reset = useCallback((key) => {
        generation.current[key] = (generation.current[key] || 0) + 1;
        setDraft(key, "");
        setThreads((prev) => ({ ...prev, [key]: { ...EMPTY_THREAD, updatedAt: Date.now() } }));
    }, []);

    const setAttachment = useCallback((key, attachment) => {
        patchThread(key, (t) => ({ ...t, attachment }));
    }, [patchThread]);

    // ---- study tools on a note (summary, quiz, flashcards) ----
    const patchStudy = useCallback((materialId, fn) => {
        setStudy((prev) => ({ ...prev, [materialId]: fn(prev[materialId] || { loading: {}, cached: {}, error: "" }) }));
    }, []);

    const generateStudy = useCallback(async (materialId, mode) => {
        patchStudy(materialId, (s) => ({ ...s, error: "", loading: { ...s.loading, [mode]: true } }));
        try {
            const res = await api.post("/ask-ai", { mode, materialId, history: [] });
            applyUsage(res.data);
            const reply = res.data?.reply || "";
            const value = mode === "summary" ? reply : parseStudy(mode, reply);
            if (!value) throw { response: { data: { error: "The AI gave an unusable answer. Please try again." } } };
            patchStudy(materialId, (s) => ({
                ...s,
                [mode]: value,
                cached: { ...s.cached, [mode]: !!res.data?.cached },
                loading: { ...s.loading, [mode]: false },
            }));
        } catch (err) {
            applyUsage(err.response?.data);
            patchStudy(materialId, (s) => ({
                ...s,
                error: err.response?.data?.error || "Something went wrong. Please try again.",
                loading: { ...s.loading, [mode]: false },
            }));
        }
    }, [patchStudy, applyUsage]);

    const clearStudy = useCallback((materialId, mode) => {
        patchStudy(materialId, (s) => { const n = { ...s }; delete n[mode]; return n; });
    }, [patchStudy]);

    const dismissStudyError = useCallback((materialId) => {
        patchStudy(materialId, (s) => ({ ...s, error: "" }));
    }, [patchStudy]);

    const value = useMemo(() => ({
        usage, threads, study,
        send, reset, setAttachment,
        generateStudy, clearStudy, dismissStudyError,
    }), [usage, threads, study, send, reset, setAttachment, generateStudy, clearStudy, dismissStudyError]);

    return <AiContext.Provider value={value}>{children}</AiContext.Provider>;
}

export const EMPTY = EMPTY_THREAD;
