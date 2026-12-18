import User from "../models/User.js";

// Checks the role against the database, not the login token. A moderator who is demoted
// or banned loses access immediately instead of when their token expires.
const requireRole = (role) => async (req, res, next) => {
    try {
        const user = req.dbUser || await User.findById(req.user.id).select("isBanned role");
        if (!user || user.isBanned || user.role !== role) {
            return res.status(403).json({ error: `Only ${role}s can access this route` });
        }
        req.dbUser = user;
        req.user.role = user.role;
        next();
    } catch (err) {
        console.error("Role check error:", err);
        res.status(500).json({ error: "Failed to verify permissions" });
    }
};
export default requireRole;
