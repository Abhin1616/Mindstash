// Limits how many jobs run at once. Extra jobs wait in a short line; if the line is full or a job
// waits too long, acquire() rejects with code "SLOTS_FULL" so the caller can say "busy" instead of
// piling more work (and memory) onto a small server.
//
//   const release = await limiter.acquire();
//   try { ... } finally { release(); }
export function createSlotLimiter({ maxRunning, maxWaiting, maxWaitMs }) {
    let running = 0;
    const queue = [];

    const full = () => Object.assign(new Error("All slots are busy"), { code: "SLOTS_FULL" });

    // Gives the slot to the next waiting job, or frees it.
    const makeRelease = () => {
        let done = false;
        return () => {
            if (done) return;
            done = true;
            const next = queue.shift();
            if (next) {
                clearTimeout(next.timer);
                next.resolve(makeRelease());
            } else {
                running--;
            }
        };
    };

    return {
        acquire() {
            if (running < maxRunning) {
                running++;
                return Promise.resolve(makeRelease());
            }
            if (queue.length >= maxWaiting) return Promise.reject(full());
            return new Promise((resolve, reject) => {
                const entry = { resolve };
                entry.timer = setTimeout(() => {
                    const i = queue.indexOf(entry);
                    if (i !== -1) queue.splice(i, 1);
                    reject(full());
                }, maxWaitMs);
                queue.push(entry);
            });
        },
        stats: () => ({ running, waiting: queue.length }),
    };
}
