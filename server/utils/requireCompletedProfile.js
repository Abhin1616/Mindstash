import UserModel from "../models/User.js";

// Loads the user once per request and keeps it on req.dbUser, so checkBannedUser and
// requireRole do not repeat the same database lookup.
export default async function requireCompletedProfile(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ error: "Log in first" });
    }

    const user = await UserModel.findById(req.user.id).select("profileCompleted isBanned role");
    if (!user?.profileCompleted) {
        return res.status(403).json({ error: "Complete academic profile first." });
    }

    req.dbUser = user;
    next();
}
