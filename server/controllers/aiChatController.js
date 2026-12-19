import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import Material from "../models/Material.js";
import AiCache from "../models/AiCache.js";
import { DAILY_LIMIT, reserveQuota, refundQuota, getRemaining } from "../utils/aiQuota.js";
import { geminiStatus, isTemporary, callWithFallback } from "../utils/geminiErrors.js";
import { createSlotLimiter } from "../utils/slotLimiter.js";

if (process.env.NODE_ENV !== "production") {
    dotenv.config();
}

const AI_TIMEOUT_MS = 60 * 1000;
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
// Override with GEMINI_MODEL in .env if Google retires this one.
const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-2.5-flash";
// Used once when the main model is overloaded (503/429) or retired (404). Set GEMINI_FALLBACK_MODEL=""
// to turn it off. Check the name in Google AI Studio, since model names change.
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL ?? "gemini-2.5-flash-lite";
const FALLBACK_DELAY_MS = 1000;

const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_TURNS = 10;
const MAX_HISTORY_CHARS = 4000;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

// A 10 MB file takes roughly 40 MB of memory while it is downloaded, encoded and sent, and the
// free server has little to spare. Only a few file-based requests run at once; the rest wait
// briefly, then get "busy" instead of risking an out-of-memory crash. Chat without a file is not limited.
const fileSlots = createSlotLimiter({
    maxRunning: parseInt(process.env.AI_MAX_CONCURRENT_FILES, 10) || 3,
    maxWaiting: 6,
    maxWaitMs: 30 * 1000,
});

const SYSTEM_PROMPT = `You are MindStash AI, a study assistant for university students.
- Be accurate, clear and concise. Use Markdown (short headings, bullets, tables where useful).
- When a study material is attached, base your answer on it and say so if the answer is not in it.
- Do not invent facts, formulas or citations. If unsure, say so.
- Stay on academic and study-related topics; politely decline anything else.`;

// Server-side prompt templates so the client cannot send arbitrary instructions.
const MODE_PROMPTS = {
    chat: (msg) => msg,
    summary: () =>
        "Summarize this material for exam revision. Give: 1) a 3-line overview, 2) key topics as bullet points, 3) important definitions/formulas, 4) likely exam questions.",
    quiz: () =>
        'Create 8 multiple-choice questions from this material, each with exactly 4 options. Respond with JSON only, in this shape: {"questions":[{"q":"question text","options":["A","B","C","D"],"answer":0,"explanation":"one line why"}]} where "answer" is the 0-based index of the correct option.',
    flashcards: () =>
        'Create 12 flashcards from this material. Respond with JSON only, in this shape: {"cards":[{"front":"question or term","back":"short answer or definition"}]}.',
    explain: (msg) =>
        `Explain the following simply, like a good teacher, with one example: ${msg}`,
};

// quiz and flashcards come back as JSON so the client can render them interactively.
const JSON_MODES = ["quiz", "flashcards"];
const validStudyJson = (mode, text) => {
    try {
        const data = JSON.parse(text);
        if (mode === "quiz") {
            return Array.isArray(data.questions) && data.questions.length > 0 &&
                data.questions.every((q) => q && typeof q.q === "string" && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
        }
        return Array.isArray(data.cards) && data.cards.length > 0 &&
            data.cards.every((c) => c && typeof c.front === "string" && typeof c.back === "string");
    } catch {
        return false;
    }
};

const IMAGE_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

const loadMaterialPart = async (material) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
        const resp = await fetch(material.fileUrl, { signal: controller.signal });
        if (!resp.ok) throw new Error(`File fetch failed (${resp.status})`);
        const buf = Buffer.from(await resp.arrayBuffer());
        if (buf.length > MAX_FILE_BYTES) throw new Error("File too large for AI");

        let mimeType = "application/pdf";
        if (material.fileType === "image") {
            const ext = material.fileUrl.split("?")[0].split(".").pop().toLowerCase();
            mimeType = IMAGE_MIME[ext] || "image/jpeg";
        }
        return { inlineData: { data: buf.toString("base64"), mimeType } };
    } finally {
        clearTimeout(timer);
    }
};

export const getAiUsage = async (req, res) => {
    try {
        res.json({ remaining: await getRemaining(req.user.id), limit: DAILY_LIMIT });
    } catch {
        res.status(500).json({ error: "Could not load AI usage" });
    }
};

const CACHEABLE = ["summary", "quiz", "flashcards"];

export const chatWithGemini = async (req, res) => {
    const { message, history = [], mode = "chat", materialId } = req.body || {};

    if (!Object.hasOwn(MODE_PROMPTS, mode)) {
        return res.status(400).json({ error: "Invalid mode" });
    }
    const text = typeof message === "string" ? message.trim() : "";
    const needsText = mode === "chat" || mode === "explain";
    if (needsText && !text) {
        return res.status(400).json({ error: "Message is required" });
    }
    if (text.length > MAX_MESSAGE_CHARS) {
        return res.status(400).json({ error: `Message too long (max ${MAX_MESSAGE_CHARS} characters)` });
    }
    if (["summary", "quiz", "flashcards"].includes(mode) && !materialId) {
        return res.status(400).json({ error: "Select a material for this action" });
    }
    if (!Array.isArray(history)) {
        return res.status(400).json({ error: "Invalid history" });
    }

    let reserved = false;
    let releaseSlot = null;
    try {
        const parts = [];
        let material = null;
        if (materialId) {
            if (!/^[a-f\d]{24}$/i.test(String(materialId))) {
                return res.status(400).json({ error: "Invalid material" });
            }
            material = await Material.findById(materialId).select("title fileUrl fileType");
            if (!material) return res.status(404).json({ error: "Material not found" });

            // Same material + same action = same answer, so serve it free for everyone.
            if (CACHEABLE.includes(mode)) {
                const hit = await AiCache.findOne({ material: material._id, mode, fileUrl: material.fileUrl });
                if (hit) {
                    return res.json({
                        reply: hit.reply,
                        material: material.title,
                        cached: true,
                        remaining: await getRemaining(req.user.id),
                    });
                }
            }
        }

        if (material) releaseSlot = await fileSlots.acquire();

        const remaining = await reserveQuota(req.user.id);
        if (remaining === null) {
            return res.status(429).json({
                error: `You've used all ${DAILY_LIMIT} AI requests for today. The limit resets at midnight UTC (5:30 AM IST).`,
                remaining: 0,
            });
        }
        reserved = true;

        if (material) parts.push(await loadMaterialPart(material));
        parts.push({ text: MODE_PROMPTS[mode](text) });

        const cleanHistory = history
            .slice(-MAX_HISTORY_TURNS)
            .filter((h) => h && typeof h.text === "string" && (h.role === "user" || h.role === "ai"))
            .map((h) => ({
                role: h.role === "ai" ? "model" : "user",
                parts: [{ text: h.text.slice(0, MAX_HISTORY_CHARS) }],
            }));
        // Gemini requires history to start with a user turn.
        while (cleanHistory.length && cleanHistory[0].role !== "user") cleanHistory.shift();

        const generationConfig = JSON_MODES.includes(mode)
            ? { maxOutputTokens: 8192, temperature: 0.4, responseMimeType: "application/json" }
            : { maxOutputTokens: 2048, temperature: 0.4 };
        const run = async (modelName) => {
            const model = genAI.getGenerativeModel({ model: modelName, systemInstruction: SYSTEM_PROMPT, generationConfig });
            const chat = model.startChat({ history: cleanHistory });
            // Do not let a hung Gemini call hold the request (and the user's quota) open forever.
            let timer;
            const timeout = new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error("Gemini request timed out")), AI_TIMEOUT_MS);
            });
            return Promise.race([chat.sendMessage(parts), timeout]).finally(() => clearTimeout(timer));
        };

        const { result, usedFallback } = await callWithFallback(run, {
            primary: MODEL_NAME,
            fallback: FALLBACK_MODEL,
            delayMs: FALLBACK_DELAY_MS,
            onFallback: (err) => console.warn(`Gemini ${MODEL_NAME} failed (${geminiStatus(err)}), trying ${FALLBACK_MODEL}`),
        });
        const reply = result.response.text();
        if (JSON_MODES.includes(mode) && !validStudyJson(mode, reply)) {
            throw new Error("AI returned malformed " + mode);
        }

        // Answers from the backup model are not cached, so everyone else still gets the main model's answer.
        if (material && CACHEABLE.includes(mode) && !usedFallback) {
            await AiCache.updateOne(
                { material: material._id, mode },
                { $set: { fileUrl: material.fileUrl, reply, createdAt: new Date() } },
                { upsert: true }
            ).catch(() => {});
        }
        res.json({ reply, material: material ? material.title : null, cached: false, remaining });
    } catch (err) {
        console.error("Gemini error:", err.message);
        if (reserved) await refundQuota(req.user.id).catch(() => {});
        const busy = isTemporary(err) || err.code === "SLOTS_FULL";
        res.status(busy ? 429 : 502).json({
            error: busy
                ? "The AI is busy right now. Try again in a minute."
                : "The AI couldn't process that. Try again, or pick a smaller file.",
        });
    } finally {
        if (releaseSlot) releaseSlot();
    }
};
