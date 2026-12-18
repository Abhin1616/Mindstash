import express from "express";
import { authLimiter } from "../utils/rateLimiters.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyToken } from "../utils/verifyToken.js";
import {
    register,
    login,
    verifyTokenSuccess,
    logout
} from "../controllers/authController.js";

const router = express.Router();

router.post("/register", authLimiter, asyncHandler(register));
router.post("/login", authLimiter, asyncHandler(login));
router.get("/verify-token", verifyToken, verifyTokenSuccess);
// No token check: someone whose token has expired must still be able to clear the cookie.
router.post("/logout", logout);
router.get("/logout", logout); // kept so a browser still running the older client can log out

export default router;
