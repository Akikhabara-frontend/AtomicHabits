import { Router, Response } from "express";
import SchedulePreferences from "../models/SchedulePreferences.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";

const router = Router();

// GET /api/preferences/schedule - Get schedule preferences
router.get(
  "/schedule",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;

      let prefs = await SchedulePreferences.findOne({ userId });
      if (!prefs) {
        prefs = await SchedulePreferences.create({
          userId,
          wakeTime: "07:00",
          sleepTime: "23:00",
          freeTimeSlots: [
            { start: "07:00", end: "08:00", label: "Morning" },
            { start: "12:00", end: "13:00", label: "Lunch break" },
            { start: "18:00", end: "22:00", label: "Evening" },
          ],
          goals: ["general"],
          preferredHabitDuration: 15,
        });
      }

      res.json({
        wakeTime: prefs.wakeTime,
        sleepTime: prefs.sleepTime,
        freeTimeSlots: prefs.freeTimeSlots,
        goals: prefs.goals,
        preferredHabitDuration: prefs.preferredHabitDuration,
        timezone: prefs.timezone,
      });
    } catch (error) {
      console.error("Get preferences error:", error);
      res.status(500).json({ error: "Failed to get preferences" });
    }
  }
);

// PUT /api/preferences/schedule - Update schedule preferences
router.put(
  "/schedule",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const {
        wakeTime,
        sleepTime,
        freeTimeSlots,
        goals,
        preferredHabitDuration,
        timezone,
      } = req.body;

      let prefs = await SchedulePreferences.findOne({ userId });
      if (!prefs) {
        prefs = await SchedulePreferences.create({
          userId,
          wakeTime: wakeTime || "07:00",
          sleepTime: sleepTime || "23:00",
          freeTimeSlots:
            freeTimeSlots ||
            [
              { start: "07:00", end: "08:00", label: "Morning" },
              { start: "12:00", end: "13:00", label: "Lunch break" },
              { start: "18:00", end: "22:00", label: "Evening" },
            ],
          goals: goals || ["general"],
          preferredHabitDuration: preferredHabitDuration ?? 15,
          timezone: timezone,
        });
      } else {
        if (wakeTime !== undefined) prefs.wakeTime = wakeTime;
        if (sleepTime !== undefined) prefs.sleepTime = sleepTime;
        if (freeTimeSlots !== undefined) prefs.freeTimeSlots = freeTimeSlots;
        if (goals !== undefined) prefs.goals = goals;
        if (preferredHabitDuration !== undefined)
          prefs.preferredHabitDuration = preferredHabitDuration;
        if (timezone !== undefined) prefs.timezone = timezone;
        await prefs.save();
      }

      res.json({
        wakeTime: prefs.wakeTime,
        sleepTime: prefs.sleepTime,
        freeTimeSlots: prefs.freeTimeSlots,
        goals: prefs.goals,
        preferredHabitDuration: prefs.preferredHabitDuration,
        timezone: prefs.timezone,
      });
    } catch (error) {
      console.error("Update preferences error:", error);
      res.status(500).json({ error: "Failed to update preferences" });
    }
  }
);

export default router;
