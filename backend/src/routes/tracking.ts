import { Router, Response } from "express";
import HabitLog from "../models/HabitLog.js";
import Habit from "../models/Habit.js";
import User from "../models/User.js";
import UserHabit from "../models/UserHabit.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import {
  checkAndAwardBadges,
  checkStreakBonus,
  getStreakMultiplier,
} from "../services/gamificationService.js";

import mongoose from "mongoose";

const router = Router();

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

async function getCurrentStreak(userId: string): Promise<{ currentStreak: number }> {
  const user = await User.findById(userId);
  if (!user || user.habits.length === 0) return { currentStreak: 0 };

  const totalHabits = user.habits.length;
  const threshold = Math.ceil(totalHabits * 0.5);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 60);

  const completedByDate = await HabitLog.aggregate<{ _id: string; count: number }>([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        date: { $gte: startDate.toISOString().split("T")[0], $lte: today.toISOString().split("T")[0] },
        completed: true,
      },
    },
    { $group: { _id: "$date", count: { $sum: 1 } } },
  ]);

  const dateMap = new Map(completedByDate.map((d) => [d._id, d.count]));
  let currentStreak = 0;
  const checkDate = new Date(today);

  for (let i = 0; i < 61; i++) {
    const dateStr = checkDate.toISOString().split("T")[0];
    const dayCompleted = (dateMap.get(dateStr) ?? 0) >= threshold;

    if (i === 0 && !dayCompleted) {
      checkDate.setDate(checkDate.getDate() - 1);
      continue;
    }
    if (dayCompleted) {
      currentStreak++;
    } else {
      break;
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return { currentStreak };
}

// POST /api/tracking/complete - Complete a habit for a date (supports multi-per-day)
router.post(
  "/complete",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { habitId, date } = req.body;
      const userId = req.userId!;
      const targetDate = date || getTodayDate();

      if (!habitId) {
        res.status(400).json({ error: "Habit ID is required" });
        return;
      }

      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const hasHabit = user.habits.some((h) => h.toString() === habitId);
      if (!hasHabit) {
        res.status(400).json({ error: "Habit not in your list. Add it first." });
        return;
      }

      const habit = await Habit.findById(habitId);
      if (!habit) {
        res.status(404).json({ error: "Habit not found" });
        return;
      }

      const prefs = await UserHabit.findOne({ userId, habitId });
      const targetCount = prefs?.frequencyType === "daily" ? (prefs.targetCount || 1) : 1;

      let log = await HabitLog.findOne({ userId, habitId, date: targetDate });
      const currentCount = log?.count ?? 0;

      if (currentCount >= targetCount) {
        res.status(400).json({ error: `Already completed ${targetCount}x for this date` });
        return;
      }

      const newCount = currentCount + 1;

      // Calculate streak-based XP multiplier
      let streakMultiplier = 1.0;
      try {
        const streakData = await getCurrentStreak(userId);
        streakMultiplier = getStreakMultiplier(streakData.currentStreak);
      } catch {
        // Fallback to 1x if streak calculation fails
      }

      const baseXp = habit.xpReward;
      const xpToAward = Math.round(baseXp * streakMultiplier);

      log = await HabitLog.findOneAndUpdate(
        { userId, habitId, date: targetDate },
        {
          completed: true,
          completedAt: new Date(),
          count: newCount,
          xpAwarded: (log?.xpAwarded ?? 0) + xpToAward,
        },
        { upsert: true, new: true }
      );

      user.xp += xpToAward;

      // Check for streak milestone bonuses
      let streakBonusXp = 0;
      let streakMilestones: string[] = [];
      try {
        const bonusResult = await checkStreakBonus(userId);
        streakBonusXp = bonusResult.bonusXp;
        streakMilestones = bonusResult.milestones;
        if (streakBonusXp > 0) {
          user.xp += streakBonusXp;
        }
      } catch {
        // Non-critical, continue
      }

      const newLevel = Math.floor(user.xp / 100) + 1;
      const leveledUp = newLevel > user.level;
      user.level = newLevel;
      await user.save();

      // Check and award badges (non-blocking)
      let newBadges: Array<{ badgeId: string; name: string; icon: string; description: string }> = [];
      try {
        const badgeResult = await checkAndAwardBadges(userId);
        newBadges = badgeResult.newBadges;
      } catch {
        // Non-critical
      }

      res.json({
        log,
        xpEarned: xpToAward,
        baseXp,
        streakMultiplier,
        streakBonusXp,
        streakMilestones,
        newBadges,
        leveledUp,
        count: newCount,
        targetCount,
        user: { level: user.level, xp: user.xp },
      });
    } catch (error: unknown) {
      if (error && typeof error === "object" && "code" in error && (error as { code: number }).code === 11000) {
        res.status(400).json({ error: "Habit already completed for this date" });
        return;
      }
      console.error("Complete habit error:", error);
      res.status(500).json({ error: "Failed to complete habit" });
    }
  }
);

// POST /api/tracking/uncomplete - Uncomplete one instance of habit for a date
router.post(
  "/uncomplete",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { habitId, date } = req.body;
      const userId = req.userId!;
      const targetDate = date || getTodayDate();

      if (!habitId) {
        res.status(400).json({ error: "Habit ID is required" });
        return;
      }

      const log = await HabitLog.findOne({
        userId,
        habitId,
        date: targetDate,
        completed: true,
      });

      if (!log) {
        res.status(404).json({ error: "No completion found for this habit on this date" });
        return;
      }

      const habit = await Habit.findById(habitId);
      const xpPerCompletion = habit?.xpReward ?? 10;
      const currentCount = (log as { count?: number }).count ?? 1;
      const xpToDeduct = Math.min(xpPerCompletion, (log as { xpAwarded?: number }).xpAwarded ?? xpPerCompletion);

      const user = await User.findById(userId);
      if (user && xpToDeduct > 0) {
        user.xp = Math.max(0, user.xp - xpToDeduct);
        user.level = Math.floor(user.xp / 100) + 1;
        await user.save();
      }

      if (currentCount <= 1) {
        await HabitLog.deleteOne({ _id: log._id });
      } else {
        await HabitLog.updateOne(
          { _id: log._id },
          {
            count: currentCount - 1,
            xpAwarded: Math.max(0, ((log as { xpAwarded?: number }).xpAwarded ?? 0) - xpToDeduct),
            completed: currentCount - 1 > 0,
          }
        );
      }

      res.json({
        message: "Habit uncompleted",
        xpDeducted: xpToDeduct,
        count: Math.max(0, currentCount - 1),
        user: user ? { level: user.level, xp: user.xp } : undefined,
      });
    } catch (error) {
      console.error("Uncomplete habit error:", error);
      res.status(500).json({ error: "Failed to uncomplete habit" });
    }
  }
);

// GET /api/tracking/today - Get today's habit status (with multi-count support)
router.get(
  "/today",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const today = getTodayDate();

      const user = await User.findById(userId).populate("habits");
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const prefs = await UserHabit.find({ userId });
      const prefsMap = new Map(prefs.map((p) => [p.habitId.toString(), p]));

      const todayLogs = await HabitLog.find({
        userId,
        date: today,
        completed: true,
      });
      const logMap = new Map(todayLogs.map((l) => [l.habitId.toString(), l]));

      let completedUnits = 0;
      let totalUnits = 0;

      const habits = (user.habits as any[]).map((habit) => {
        const p = prefsMap.get(habit._id.toString());
        const targetCount = p?.frequencyType === "daily" ? (p.targetCount || 1) : 1;
        const log = logMap.get(habit._id.toString());
        const currentCount = (log as { count?: number })?.count ?? 0;
        const isFullyCompleted = currentCount >= targetCount;
        completedUnits += currentCount;
        totalUnits += targetCount;

        return {
          _id: habit._id,
          title: habit.title,
          description: habit.description,
          difficulty: habit.difficulty,
          xpReward: habit.xpReward,
          category: habit.category,
          completed: isFullyCompleted,
          currentCount,
          targetCount,
          frequencyType: p?.frequencyType ?? "daily",
        };
      });

      res.json({
        date: today,
        habits,
        completedCount: habits.filter((h) => h.completed).length,
        totalCount: user.habits.length,
        completedUnits,
        totalUnits,
      });
    } catch (error) {
      console.error("Get today error:", error);
      res.status(500).json({ error: "Failed to get today's habits" });
    }
  }
);

// GET /api/tracking/logs?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
router.get(
  "/logs",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        res.status(400).json({ error: "startDate and endDate are required" });
        return;
      }

      const logs = await HabitLog.find({
        userId,
        date: { $gte: startDate as string, $lte: endDate as string },
        completed: true,
      })
        .populate("habitId", "title category difficulty xpReward")
        .sort({ date: 1 });

      res.json({ logs });
    } catch (error) {
      console.error("Get logs error:", error);
      res.status(500).json({ error: "Failed to get logs" });
    }
  }
);

// GET /api/tracking/streak - Get current streak (optimized, single aggregation)
router.get(
  "/streak",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;

      const user = await User.findById(userId);
      if (!user || user.habits.length === 0) {
        res.json({ currentStreak: 0, longestStreak: 0, totalCompletions: 0 });
        return;
      }

      const totalHabits = user.habits.length;
      const threshold = Math.ceil(totalHabits * 0.5);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startDate = new Date(today);
      startDate.setDate(startDate.getDate() - 364);

      const startStr = startDate.toISOString().split("T")[0];
      const endStr = today.toISOString().split("T")[0];

      const completedByDate = await HabitLog.aggregate<{ _id: string; count: number }>([
        {
          $match: {
            userId: userId,
            date: { $gte: startStr, $lte: endStr },
            completed: true,
          },
        },
        { $group: { _id: "$date", count: { $sum: 1 } } },
      ]);

      const dateMap = new Map(completedByDate.map((d) => [d._id, d.count]));

      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 0;
      const checkDate = new Date(today);

      for (let i = 0; i < 365; i++) {
        const dateStr = checkDate.toISOString().split("T")[0];
        const completedCount = dateMap.get(dateStr) ?? 0;
        const dayCompleted = completedCount >= threshold;

        if (i === 0 && !dayCompleted) {
          checkDate.setDate(checkDate.getDate() - 1);
          continue;
        }

        if (dayCompleted) {
          if (i <= 1 || currentStreak > 0) currentStreak++;
          tempStreak++;
          longestStreak = Math.max(longestStreak, tempStreak);
        } else {
          if (currentStreak > 0) break;
          tempStreak = 0;
        }
        checkDate.setDate(checkDate.getDate() - 1);
      }

      const totalCompletions = await HabitLog.countDocuments({
        userId,
        completed: true,
      });

      res.json({
        currentStreak,
        longestStreak,
        totalCompletions,
      });
    } catch (error) {
      console.error("Get streak error:", error);
      res.status(500).json({ error: "Failed to get streak" });
    }
  }
);

export default router;

