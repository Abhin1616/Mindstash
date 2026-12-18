import { banSchema } from "../joiSchemas/banSchema.js";
import User from "../models/User.js";
import validate from "../utils/validate.js";
import { escapeRegex } from "../utils/escapeRegex.js";

export const banUser = async (req, res) => {
    const { userId } = req.params;

    if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ error: "Request body cannot be empty" });
    }

    const { error } = validate(banSchema, req.body);
    if (error) {
        return res.status(400).json({ error });
    }

    const { reason } = req.body;

    try {
        const user = await User.findById(userId)
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        if (user.role == "moderator") {
            return res.status(404).json({ error: "You cannot ban a moderator" });
        }
        user.isBanned = true;
        user.banReason = reason.trim();
        await user.save()
        res.json({ message: "User banned successfully" });
    } catch (err) {
        console.error("Ban error:", err);
        res.status(500).json({ error: "Failed to ban user" });
    }
};

export const unbanUser = async (req, res) => {
    const { userId } = req.params;

    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        if (user.isBanned == false) {
            return res.status(400).json({ error: "User is not banned" });
        }
        user.isBanned = false;
        user.banReason = "";
        await user.save()
        res.json({ message: "User unbanned successfully" });
    } catch (err) {
        console.error("Unban error:", err);
        res.status(500).json({ error: "Failed to unban user" });
    }
};

export const getUsersForModeration = async (req, res) => {
    const { banned, search, page = 1 } = req.query;
    const limit = 10;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);

    // Moderators are never listed here.
    const base = { role: { $ne: "moderator" } };
    const filtered = { ...base };

    if (banned === "true") filtered.isBanned = true;

    // Search by name or email. Escaped so the text is matched literally.
    if (typeof search === "string" && search.trim()) {
        const pattern = new RegExp(escapeRegex(search.trim().slice(0, 60)), "i");
        filtered.$or = [{ email: pattern }, { name: pattern }];
    }

    try {
        const [users, total, bannedCount] = await Promise.all([
            User.find(filtered)
                .sort({ email: 1 })
                .skip((pageNum - 1) * limit)
                .limit(limit)
                .select("name email isBanned banReason")
                .lean(),
            User.countDocuments(filtered),
            User.countDocuments({ ...base, isBanned: true }),
        ]);

        res.json({
            users,
            total,              // accounts matching the current tab and search
            userCount: total,   // kept for older clients
            bannedCount,        // all banned accounts, for the tab badge
            page: pageNum,
            totalPages: Math.ceil(total / limit),
        });
    } catch (err) {
        console.error("Fetch users error:", err);
        res.status(500).json({ error: "Failed to fetch users" });
    }
};
