import completeProfileSchema from "../joiSchemas/completeProfileSchema.js";
import User from "../models/User.js";
import validate from "../utils/validate.js";
import jwt from "jsonwebtoken";

export const completeProfile = async (req, res) => {
    if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ error: "Request body cannot be empty" });
    }
    const { program, branch, semester } = req.body;
    const { valid, error } = validate(completeProfileSchema, { program, branch, semester });
    if (!valid) return res.status(400).json({ error });

    if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET is missing or empty in server/.env (a '#' in the value cuts it off)");
        return res.status(500).json({ error: "Server is misconfigured: JWT_SECRET is not set" });
    }
    // The id comes from the signed cookie set after Google sign-in, so nobody can finish
    // (and log in as) someone else's half-created account by guessing an id.
    let userId;
    try {
        const signup = jwt.verify(req.cookies?.profile_token || "", process.env.JWT_SECRET);
        if (signup.purpose !== "complete-profile") throw new Error("wrong token");
        userId = signup.id;
    } catch {
        return res.status(401).json({ error: "Your sign-up session expired. Please sign in with Google again." });
    }

    const user = await User.findById(userId);
    if (!user) {
        return res.status(404).json({ error: "User not found" });
    }
    if (user.profileCompleted) {
        return res.status(403).json({ error: "You cannot do this action" });
    }

    user.program = program;
    user.branch = branch;
    user.semester = semester;
    user.profileCompleted = true;

    await user.save();
    const token = jwt.sign(
        { id: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    res.cookie("acc_token", token, {
        httpOnly: true,
        secure: true,
        sameSite: "None",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.clearCookie("profile_token", { httpOnly: true, secure: true, sameSite: "None" });
    res.status(200).json({ message: "Profile completed successfully" });
};
