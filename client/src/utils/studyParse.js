// Quiz and flashcards come from the server as JSON text.
export function parseStudy(mode, reply) {
    if (typeof reply !== "string") return null;
    const clean = reply.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    try {
        const data = JSON.parse(clean);
        if (mode === "quiz" && Array.isArray(data.questions) && data.questions.length) return data.questions;
        if (mode === "flashcards" && Array.isArray(data.cards) && data.cards.length) return data.cards;
    } catch { /* not JSON */ }
    return null;
}

// For the plain chat page, turn quiz/flashcards JSON into readable Markdown.
export function studyToMarkdown(mode, reply) {
    const parsed = parseStudy(mode, reply);
    if (!parsed) return reply;
    if (mode === "flashcards") {
        const esc = (t) => String(t).replace(/\|/g, "\\|").replace(/\n/g, " ");
        return "| Question | Answer |\n|---|---|\n" + parsed.map((c) => `| ${esc(c.front)} | ${esc(c.back)} |`).join("\n");
    }
    const letters = "ABCDEFGH";
    const qs = parsed.map((q, i) => `**${i + 1}. ${q.q}**\n\n` + q.options.map((o, j) => `- ${letters[j]}. ${o}`).join("\n")).join("\n\n");
    const key = parsed.map((q, i) => `${i + 1}. **${letters[q.answer]}**: ${q.explanation || ""}`).join("\n");
    return `${qs}\n\n---\n\n**Answer key**\n\n${key}`;
}
