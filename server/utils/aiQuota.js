import "dotenv/config";
import AiUsage from "../models/AiUsage.js";

export const DAILY_LIMIT = parseInt(process.env.AI_DAILY_LIMIT, 10) || 15;

const today = () => new Date().toISOString().slice(0, 10);

// Atomically reserve one request. Returns the number remaining after this one,
// or null if the user has no quota left.
export const reserveQuota = async (userId) => {
    const day = today();
    try {
        const doc = await AiUsage.findOneAndUpdate(
            { user: userId, day, count: { $lt: DAILY_LIMIT } },
            { $inc: { count: 1 } },
            { upsert: true, new: true }
        );
        return DAILY_LIMIT - doc.count;
    } catch (err) {
        // The filter fails at the limit and the upsert then hits the unique index.
        if (err.code === 11000) return null;
        throw err;
    }
};

// Give the request back (used when the AI call fails).
export const refundQuota = (userId) =>
    AiUsage.updateOne({ user: userId, day: today(), count: { $gt: 0 } }, { $inc: { count: -1 } });

export const getRemaining = async (userId) => {
    const doc = await AiUsage.findOne({ user: userId, day: today() }).select("count");
    return Math.max(0, DAILY_LIMIT - (doc?.count || 0));
};
