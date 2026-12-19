import test from "node:test";
import assert from "node:assert/strict";
import { createSlotLimiter } from "../utils/slotLimiter.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test("never runs more than maxRunning jobs at once, and finishes them all", async () => {
    const limiter = createSlotLimiter({ maxRunning: 2, maxWaiting: 10, maxWaitMs: 1000 });
    let active = 0, peak = 0, done = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
        const release = await limiter.acquire();
        try { active++; peak = Math.max(peak, active); await sleep(10); active--; done++; } finally { release(); }
    }));
    assert.equal(peak, 2);
    assert.equal(done, 6);
    assert.deepEqual(limiter.stats(), { running: 0, waiting: 0 });
});

test("rejects when the waiting line is full", async () => {
    const limiter = createSlotLimiter({ maxRunning: 1, maxWaiting: 1, maxWaitMs: 1000 });
    const first = await limiter.acquire();
    const waiting = limiter.acquire();                       // takes the one waiting place
    await assert.rejects(() => limiter.acquire(), { code: "SLOTS_FULL" });
    first();
    (await waiting)();
    assert.deepEqual(limiter.stats(), { running: 0, waiting: 0 });
});

test("rejects a job that waits too long, without leaking its place", async () => {
    const limiter = createSlotLimiter({ maxRunning: 1, maxWaiting: 3, maxWaitMs: 20 });
    const first = await limiter.acquire();
    await assert.rejects(() => limiter.acquire(), { code: "SLOTS_FULL" });
    assert.equal(limiter.stats().waiting, 0);
    first();
    const again = await limiter.acquire();                   // slot is usable again
    again();
});

test("the slot is released when the job throws, and releasing twice is harmless", async () => {
    const limiter = createSlotLimiter({ maxRunning: 1, maxWaiting: 1, maxWaitMs: 1000 });
    await assert.rejects(async () => {
        const release = await limiter.acquire();
        try { throw new Error("boom"); } finally { release(); release(); }
    });
    assert.deepEqual(limiter.stats(), { running: 0, waiting: 0 });
    (await limiter.acquire())();
});
