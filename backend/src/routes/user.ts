import { Router, Response } from "express";
import User from "../models/User.js";
import UserHabit from "../models/UserHabit.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";

const router = Router();

// GET /api/user/profile - Get current user profile (with habit frequency)
router.get(
  "/profile",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const user = await User.findById(req.userId)
        .select("-password")
        .populate("habits");

      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const prefs = await UserHabit.find({ userId: req.userId });
      const prefsMap = new Map(prefs.map((p) => [p.habitId.toString(), p]));

      const userObj = user.toObject() as unknown as Record<string, unknown>;
      const habitsArr = user.habits as Array<{ _id: { toString: () => string }; toObject?: () => Record<string, unknown> }>;
      userObj.habits = habitsArr.map((h) => {
        const obj = typeof h.toObject === "function" ? h.toObject() : h;
        const p = prefsMap.get(h._id.toString());
        return {
          ...(obj as Record<string, unknown>),
          frequencyType: p?.frequencyType ?? "daily",
          targetCount: p?.targetCount ?? 1,
        };
      });

      res.json({ user: userObj });
    } catch (error) {
      console.error("Get profile error:", error);
      res.status(500).json({ error: "Failed to get profile" });
    }
  }
);

// PUT /api/user/profile - Update user profile
router.put(
  "/profile",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { name } = req.body;

      const user = await User.findByIdAndUpdate(
        req.userId,
        { name: name?.trim() },
        { new: true, runValidators: true }
      ).select("-password");

      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      res.json({ user });
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  }
);

// POST /api/user/habits - Add habit to user profile with frequency
router.post(
  "/habits",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { habitId, frequencyType, targetCount } = req.body;

      if (!habitId) {
        res.status(400).json({ error: "Habit ID is required" });
        return;
      }

      const user = await User.findByIdAndUpdate(
        req.userId,
        { $addToSet: { habits: habitId } },
        { new: true }
      )
        .select("-password")
        .populate("habits");

      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      await UserHabit.findOneAndUpdate(
        { userId: req.userId, habitId },
        {
          frequencyType: frequencyType || "daily",
          targetCount: Math.min(20, Math.max(1, targetCount ?? 1)),
        },
        { upsert: true, new: true }
      );

      const prefs = await UserHabit.find({ userId: req.userId });
      const prefsMap = new Map(prefs.map((p) => [p.habitId.toString(), p]));

      const userObj = user.toObject() as unknown as Record<string, unknown>;
      userObj.id = userObj._id;
      const habitsArr = (user.habits as Array<{ _id: { toString: () => string }; toObject?: () => Record<string, unknown> } | null>).filter(Boolean);
      userObj.habits = habitsArr.map((h) => {
        const obj = typeof h!.toObject === "function" ? h!.toObject() : h;
        const p = prefsMap.get(h!._id.toString());
        return {
          ...(obj as Record<string, unknown>),
          frequencyType: p?.frequencyType ?? "daily",
          targetCount: p?.targetCount ?? 1,
        };
      });

      res.json({ user: userObj });
    } catch (error) {
      console.error("Add habit error:", error);
      res.status(500).json({ error: "Failed to add habit" });
    }
  }
);

// PUT /api/user/habits/:habitId/preferences - Update habit frequency
router.put(
  "/habits/:habitId/preferences",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { habitId } = req.params;
      const { frequencyType, targetCount } = req.body;

      const user = await User.findById(req.userId);
      if (!user || !user.habits.some((h) => h.toString() === habitId)) {
        res.status(404).json({ error: "Habit not in your profile" });
        return;
      }

      const prefs = await UserHabit.findOneAndUpdate(
        { userId: req.userId, habitId },
        {
          ...(frequencyType && { frequencyType }),
          ...(targetCount !== undefined && {
            targetCount: Math.min(20, Math.max(1, targetCount)),
          }),
        },
        { upsert: true, new: true }
      );

      res.json({
        frequencyType: prefs.frequencyType,
        targetCount: prefs.targetCount,
      });
    } catch (error) {
      console.error("Update habit preferences error:", error);
      res.status(500).json({ error: "Failed to update preferences" });
    }
  }
);

// DELETE /api/user/habits/:habitId - Remove habit from user profile
router.delete(
  "/habits/:habitId",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { habitId } = req.params;

      const user = await User.findByIdAndUpdate(
        req.userId,
        { $pull: { habits: habitId } },
        { new: true }
      )
        .select("-password")
        .populate("habits");

      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      await UserHabit.deleteOne({ userId: req.userId, habitId });

      res.json({ user });
    } catch (error) {
      console.error("Remove habit error:", error);
      res.status(500).json({ error: "Failed to remove habit" });
    }
  }
);

// POST /api/user/xp - Add XP to user
router.post(
  "/xp",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { amount } = req.body;

      if (typeof amount !== "number" || amount <= 0) {
        res.status(400).json({ error: "Valid XP amount is required" });
        return;
      }

      const user = await User.findById(req.userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      user.xp += amount;

      // Level up logic: 100 XP per level
      const newLevel = Math.floor(user.xp / 100) + 1;
      const leveledUp = newLevel > user.level;
      user.level = newLevel;

      await user.save();

      res.json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          level: user.level,
          xp: user.xp,
        },
        leveledUp,
      });
    } catch (error) {
      console.error("Add XP error:", error);
      res.status(500).json({ error: "Failed to add XP" });
    }
  }
);

export default router;

