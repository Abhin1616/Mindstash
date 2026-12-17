import express from "express";
import dotenv from "dotenv";
if (process.env.NODE_ENV !== "production") {
    dotenv.config();
}
import passport from "passport";
import { handleGoogleRedirect } from "../controllers/googleAuthController.js";

const router = express.Router();
const isProd = process.env.NODE_ENV === "production";

router.get(
    "/auth/google",
    passport.authenticate("google", { scope: ["profile", "email"] })
);

// Custom callback so failures are logged (and shown in dev) instead of a blank 500.
router.get("/auth/google/callback", (req, res, next) => {
    passport.authenticate("google", { session: false }, (err, user, info) => {
        if (err) {
            console.error("Google auth failed:", err);
            if (!isProd) {
                return res.status(500).json({
                    stage: "passport/google",
                    name: err.name,
                    message: err.message,
                    detail: err.oauthError?.data || undefined,
                });
            }
            return res.redirect(`${process.env.CLIENT_ORIGIN}/auth?error=google_failed`);
        }
        if (!user) {
            return res.redirect(`${process.env.CLIENT_ORIGIN}/auth?error=email_already_registered`);
        }
        req.user = user;
        try {
            return handleGoogleRedirect(req, res);
        } catch (e) {
            console.error("Google redirect handler failed:", e);
            if (!isProd) {
                return res.status(500).json({ stage: "after-login", name: e.name, message: e.message });
            }
            return res.redirect(`${process.env.CLIENT_ORIGIN}/auth?error=google_failed`);
        }
    })(req, res, next);
});

export default router;
