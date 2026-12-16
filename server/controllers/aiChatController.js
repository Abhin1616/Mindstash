import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import Material from "../models/Material.js";

if (process.env.NODE_ENV !== "production") {
    dotenv.config();
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
// Override with GEMINI_MODEL in .env if Google retires this one.
const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_TURNS = 10;
const MAX_HISTORY_CHARS = 4000;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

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
        "Create 8 multiple-choice questions from this material with 4 options each. Put the answer key with one-line explanations at the end.",
    flashcards: () =>
        "Create 12 flashcards from this material as a Markdown table with columns: Question | Answer.",
    explain: (msg) =>
        `Explain the following simply, like a good teacher, with one example: ${msg}`,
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

    try {
        const parts = [];
        let material = null;
        if (materialId) {
            if (!/^[a-f\d]{24}$/i.test(String(materialId))) {
                return res.status(400).json({ error: "Invalid material" });
            }
            material = await Material.findById(materialId).select("title fileUrl fileType");
            if (!material) return res.status(404).json({ error: "Material not found" });
            parts.push(await loadMaterialPart(material));
        }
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

        const model = genAI.getGenerativeModel({
            model: MODEL_NAME,
            systemInstruction: SYSTEM_PROMPT,
            generationConfig: { maxOutputTokens: 2048, temperature: 0.4 },
        });
        const chat = model.startChat({ history: cleanHistory });
        const result = await chat.sendMessage(parts);
        res.json({ reply: result.response.text(), material: material ? material.title : null });
    } catch (err) {
        console.error("Gemini error:", err.message);
        const busy = /429|quota|rate/i.test(err.message);
        res.status(busy ? 429 : 502).json({
            error: busy
                ? "The AI is busy right now. Try again in a minute."
                : "The AI couldn't process that. Try again, or pick a smaller file.",
        });
    }
};
