import mongoose from "mongoose";

// Cached AI output for a material (summary / quiz / flashcards), shared by all students.
const aiCacheSchema = new mongoose.Schema({
    material: { type: mongoose.Schema.Types.ObjectId, ref: "Material", required: true },
    mode: { type: String, enum: ["summary", "quiz", "flashcards"], required: true },
    fileUrl: { type: String, required: true }, // invalidates the cache if the file changes
    reply: { type: String, required: true },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 }, // 30 days
});
aiCacheSchema.index({ material: 1, mode: 1 }, { unique: true });

export default mongoose.model("AiCache", aiCacheSchema);
