import { Router, Response } from "express";
import User from "../models/User.js";
import HabitLog from "../models/HabitLog.js";
import Badge from "../models/Badge.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";

const router = Router();

// GET /api/leaderboard - Get global leaderboard
router.get(
  "/",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const sortBy = (req.query.sortBy as string) || "xp";

      const sortField = sortBy === "completions" ? "xp" : "xp";
      const topUsers = await User.find()
        .select("name level xp title habits")
        .sort({ [sortField]: -1 })
        .limit(limit);

      const leaderboard = await Promise.all(
        topUsers.map(async (u, index) => {
          const [totalCompletions, badgeCount] = await Promise.all([
            HabitLog.countDocuments({ userId: u._id, completed: true }),
            Badge.countDocuments({ userId: u._id }),
          ]);

          return {
            rank: index + 1,
            userId: u._id,
            name: u.name,
            level: u.level,
            xp: u.xp,
            title: (u as unknown as { title?: string }).title || "Newcomer",
            habitsCount: u.habits.length,
            totalCompletions,
            badgeCount,
            isCurrentUser: u._id.toString() === userId,
          };
        })
      );

      // Re-sort by completions if requested
      if (sortBy === "completions") {
        leaderboard.sort((a, b) => b.totalCompletions - a.totalCompletions);
        leaderboard.forEach((u, i) => (u.rank = i + 1));
      }

      let currentUserRank = null;
      const currentUserInList = leaderboard.find((u) => u.isCurrentUser);

      if (!currentUserInList) {
        const currentUser = await User.findById(userId);
        if (currentUser) {
          const usersAbove = await User.countDocuments({
            xp: { $gt: currentUser.xp },
          });
          const [totalCompletions, badgeCount] = await Promise.all([
            HabitLog.countDocuments({ userId: currentUser._id, completed: true }),
            Badge.countDocuments({ userId: currentUser._id }),
          ]);

          currentUserRank = {
            rank: usersAbove + 1,
            userId: currentUser._id,
            name: currentUser.name,
            level: currentUser.level,
            xp: currentUser.xp,
            title: (currentUser as unknown as { title?: string }).title || "Newcomer",
            habitsCount: currentUser.habits.length,
            totalCompletions,
            badgeCount,
            isCurrentUser: true,
          };
        }
      }

      const totalUsers = await User.countDocuments();

      res.json({ leaderboard, currentUserRank, totalUsers });
    } catch (error) {
      console.error("Leaderboard error:", error);
      res.status(500).json({ error: "Failed to get leaderboard" });
    }
  }
);

export default router;
