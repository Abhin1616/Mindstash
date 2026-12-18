import Report from "../models/Report.js";
import User from "../models/User.js";

// Small numbers for the moderation hub badges.
export const getModerationSummary = async (req, res) => {
    const [pending, bannedUsers] = await Promise.all([
        // Only reports whose note still exists, matching what the Reports page lists.
        Report.aggregate([
            { $match: { status: "pending" } },
            { $lookup: { from: "materials", localField: "material", foreignField: "_id", as: "m" } },
            { $match: { "m.0": { $exists: true } } },
            { $count: "n" },
        ]),
        User.countDocuments({ role: { $ne: "moderator" }, isBanned: true }),
    ]);
    res.json({ pendingReports: pending[0]?.n || 0, bannedUsers });
};
