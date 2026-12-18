import dotenv from "dotenv";
if (process.env.NODE_ENV !== "production") {
    dotenv.config();
}

import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;

export const verifyToken = (req, res, next) => {
    const token = req.cookies.acc_token;
    if (!token) return res.status(403).json({ message: "Log in first" });
    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (err) {
        const msg = err.name === "TokenExpiredError"
            ? "Token expired. Log in again."
            : "Invalid token";
        res.status(403).json({ message: msg });
    }
};

// For public routes that show a little more to logged-in users (e.g. moderators).
// A missing or invalid token simply means "not logged in"; it never blocks the request.
export const optionalAuth = (req, _res, next) => {
    const token = req.cookies?.acc_token;
    if (token) {
        try {
            req.user = jwt.verify(token, JWT_SECRET);
        } catch {
            // treat as logged out
        }
    }
    next();
};
