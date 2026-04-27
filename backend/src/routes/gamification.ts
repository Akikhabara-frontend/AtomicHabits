import { Router, Response } from "express";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import {
  getGamificationProfile,
  checkAndAwardBadges,
} from "../services/gamificationService.js";
import { BADGE_DEFINITIONS, TITLE_DEFINITIONS } from "../data/badges.js";

const router = Router();

// GET /api/gamification/profile - Get user's gamification profile (badges, titles, stats)
router.get(
  "/profile",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const profile = await getGamificationProfile(userId);
      res.json(profile);
    } catch (error) {
      console.error("Gamification profile error:", error);
      res.status(500).json({ error: "Failed to get gamification profile" });
    }
  }
);

// POST /api/gamification/check-badges - Manually trigger badge check
router.post(
  "/check-badges",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const result = await checkAndAwardBadges(userId);
      res.json(result);
    } catch (error) {
      console.error("Check badges error:", error);
      res.status(500).json({ error: "Failed to check badges" });
    }
  }
);

// GET /api/gamification/badges - Get all badge definitions
router.get(
  "/badges",
  async (_req, res: Response): Promise<void> => {
    try {
      res.json({ badges: BADGE_DEFINITIONS });
    } catch (error) {
      console.error("Get badges error:", error);
      res.status(500).json({ error: "Failed to get badges" });
    }
  }
);

// GET /api/gamification/titles - Get all title definitions
router.get(
  "/titles",
  async (_req, res: Response): Promise<void> => {
    try {
      res.json({ titles: TITLE_DEFINITIONS });
    } catch (error) {
      console.error("Get titles error:", error);
      res.status(500).json({ error: "Failed to get titles" });
    }
  }
);

export default router;
