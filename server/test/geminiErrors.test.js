import test from "node:test";
import assert from "node:assert/strict";
import { geminiStatus, isTemporary, shouldFallback } from "../utils/geminiErrors.js";

const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

test("reads the status from the error or from the message", () => {
    assert.equal(geminiStatus({ status: 503 }), 503);
    assert.equal(geminiStatus(new Error(`[GoogleGenerativeAI Error]: Error fetching from ${url}: [503 Service Unavailable] busy`)), 503);
    assert.equal(geminiStatus(new Error("Gemini request timed out")), null);
});

test("503 and 429 are temporary and fall back", () => {
    for (const status of [429, 503]) {
        assert.equal(isTemporary({ status }), true);
        assert.equal(shouldFallback({ status }), true);
    }
});

test("a retired model (404) falls back but is not 'busy'", () => {
    assert.equal(isTemporary({ status: 404 }), false);
    assert.equal(shouldFallback({ status: 404 }), true);
});

test("the word 'generateContent' in the URL no longer looks like a rate limit", () => {
    const err = new Error(`Error fetching from ${url}: [404 Not Found] model not found`);
    assert.equal(isTemporary(err), false);
    const bad = new Error(`Error fetching from ${url}: [400 Bad Request] invalid argument`);
    assert.equal(shouldFallback(bad), false);
});

test("timeouts and malformed output are not retried", () => {
    assert.equal(shouldFallback(new Error("Gemini request timed out")), false);
    assert.equal(shouldFallback(new Error("AI returned malformed quiz")), false);
});

import { callWithFallback } from "../utils/geminiErrors.js";
const noWait = { sleep: async () => {} };

test("main model works: fallback is never called", async () => {
    const calls = [];
    const out = await callWithFallback(async (m) => (calls.push(m), "ok"), { primary: "main", fallback: "lite", ...noWait });
    assert.deepEqual(calls, ["main"]);
    assert.equal(out.usedFallback, false);
});

test("503 on the main model: one try on the fallback", async () => {
    const calls = [];
    const out = await callWithFallback(
        async (m) => { calls.push(m); if (m === "main") throw { status: 503 }; return "from lite"; },
        { primary: "main", fallback: "lite", ...noWait }
    );
    assert.deepEqual(calls, ["main", "lite"]);
    assert.equal(out.result, "from lite");
    assert.equal(out.usedFallback, true);
});

test("both busy: the fallback error is thrown, no third attempt", async () => {
    const calls = [];
    await assert.rejects(() => callWithFallback(async (m) => { calls.push(m); throw { status: 503 }; }, { primary: "main", fallback: "lite", ...noWait }));
    assert.equal(calls.length, 2);
});

test("a non-temporary error or no fallback is not retried", async () => {
    let n = 0;
    await assert.rejects(() => callWithFallback(async () => { n++; throw { status: 400 }; }, { primary: "main", fallback: "lite", ...noWait }));
    await assert.rejects(() => callWithFallback(async () => { n++; throw { status: 503 }; }, { primary: "main", fallback: "", ...noWait }));
    assert.equal(n, 2);
});
