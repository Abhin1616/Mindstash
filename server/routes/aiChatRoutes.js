import express from "express";
import { chatWithGemini, getAiUsage } from "../controllers/aiChatController.js";
import { verifyToken } from "../utils/verifyToken.js";
import { aiLimiter } from "../utils/rateLimiters.js";
import { checkBannedUser } from "../utils/checkBannedUser.js";

const router = express.Router();

router.post("/ask-ai", verifyToken, checkBannedUser, aiLimiter, chatWithGemini);

router.get("/ai-usage", verifyToken, checkBannedUser, getAiUsage);

export default router;
