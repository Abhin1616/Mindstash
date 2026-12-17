import mongoose from "mongoose";

// One document per user per day; `count` is the number of AI requests used.
const aiUsageSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, required: true }, // YYYY-MM-DD (UTC)
    count: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 3 }, // clean up after 3 days
});
aiUsageSchema.index({ user: 1, day: 1 }, { unique: true });

export default mongoose.model("AiUsage", aiUsageSchema);
