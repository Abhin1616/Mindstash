import express from "express";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyToken } from "../utils/verifyToken.js";
import requireCompletedProfile from "../utils/requireCompletedProfile.js";
import requireRole from "../utils/requireRole.js";
import { getModerationSummary } from "../controllers/moderationController.js";

const router = express.Router();

router.get("/moderation/summary", verifyToken, requireCompletedProfile, requireRole("moderator"), asyncHandler(getModerationSummary));

export default router;
