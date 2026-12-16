import { rateLimit } from "express-rate-limit";

const base = { standardHeaders: true, legacyHeaders: false };

// Broad safety net for every route.
export const globalLimiter = rateLimit({
    ...base,
    windowMs: 15 * 60 * 1000,
    limit: 600,
    message: { error: "Too many requests. Please slow down." },
});

// Brute-force protection for login / register.
export const authLimiter = rateLimit({
    ...base,
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: { error: "Too many attempts. Try again in a few minutes." },
});

// AI calls cost real money, so limit per logged-in user (falls back to IP).
export const aiLimiter = rateLimit({
    ...base,
    windowMs: 60 * 1000,
    limit: 8,
    keyGenerator: (req) => req.user?.id || req.ip,
    validate: { keyGeneratorIpFallback: false },
    message: { error: "You're sending AI requests too fast. Wait a minute and try again." },
});
