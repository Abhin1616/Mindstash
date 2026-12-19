// Google's SDK throws errors with a numeric `status` for HTTP failures. Older paths only put it
// in the message ("[503 Service Unavailable] ..."), so read both. Never match words like "rate":
// the request URL contains "generateContent", which made every failure look like "busy".
export const geminiStatus = (err) => {
    if (Number.isInteger(err?.status)) return err.status;
    const m = /\[(\d{3})\b/.exec(String(err?.message || ""));
    return m ? Number(m[1]) : null;
};

const TEMPORARY = new Set([429, 500, 502, 503, 504]);

// Google is overloaded or rate limiting us. Trying again, or another model, may work.
export const isTemporary = (err) => {
    const status = geminiStatus(err);
    if (status !== null) return TEMPORARY.has(status);
    return /RESOURCE_EXHAUSTED|overloaded|high demand/i.test(String(err?.message || ""));
};

// Worth one attempt on the fallback model: temporary trouble, or the main model was retired (404).
export const shouldFallback = (err) => isTemporary(err) || geminiStatus(err) === 404;

// Runs run(model) on the main model. If Google is overloaded or the model is gone, waits briefly
// and tries the fallback model once. Any other error is thrown straight away.
export async function callWithFallback(run, { primary, fallback, delayMs = 1000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), onFallback = () => {} }) {
    try {
        return { result: await run(primary), usedFallback: false };
    } catch (err) {
        if (!fallback || fallback === primary || !shouldFallback(err)) throw err;
        onFallback(err);
        await sleep(delayMs);
        return { result: await run(fallback), usedFallback: true };
    }
}
