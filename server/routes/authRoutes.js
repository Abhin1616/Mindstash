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
router.get("/logout", verifyToken, logout);

export default router;
