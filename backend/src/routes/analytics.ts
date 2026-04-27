import { Router, Response } from "express";
import HabitLog from "../models/HabitLog.js";
import User from "../models/User.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";

const router = Router();

// Helper: get date string
function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

// Helper: get dates between range
function getDateRange(startDate: Date, endDate: Date): string[] {
  const dates: string[] = [];
  const current = new Date(startDate);
  while (current <= endDate) {
    dates.push(formatDate(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

// GET /api/analytics/weekly - Get weekly analytics
router.get(
  "/weekly",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;

      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const totalHabits = user.habits.length;
      if (totalHabits === 0) {
        res.json({
          days: [],
          weeklyCompletionRate: 0,
          totalCompleted: 0,
          totalPossible: 0,
        });
        return;
      }

      // Current week (Mon-Sun)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dayOfWeek = today.getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = new Date(today);
      monday.setDate(today.getDate() + mondayOffset);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);

      const dates = getDateRange(monday, sunday);
      const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

      // Get all logs for this week
      const logs = await HabitLog.find({
        userId,
        date: { $gte: dates[0], $lte: dates[dates.length - 1] },
        completed: true,
      });

      let totalCompleted = 0;

      const days = dates.map((date, index) => {
        const dayLogs = logs.filter((l) => l.date === date);
        const completed = dayLogs.length;
        totalCompleted += completed;
        const rate = totalHabits > 0 ? Math.round((completed / totalHabits) * 100) : 0;

        return {
          date,
          day: dayNames[index],
          completed,
          total: totalHabits,
          rate,
        };
      });

      const totalPossible = totalHabits * 7;
      const weeklyCompletionRate =
        totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

      res.json({
        days,
        weeklyCompletionRate,
        totalCompleted,
        totalPossible,
      });
    } catch (error) {
      console.error("Weekly analytics error:", error);
      res.status(500).json({ error: "Failed to get weekly analytics" });
    }
  }
);

// GET /api/analytics/monthly - Get monthly analytics
router.get(
  "/monthly",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const { month, year } = req.query;

      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const totalHabits = user.habits.length;
      const now = new Date();
      const targetMonth = month ? parseInt(month as string) - 1 : now.getMonth();
      const targetYear = year ? parseInt(year as string) : now.getFullYear();

      const firstDay = new Date(targetYear, targetMonth, 1);
      const lastDay = new Date(targetYear, targetMonth + 1, 0);
      const dates = getDateRange(firstDay, lastDay);

      // Get all logs for this month
      const logs = await HabitLog.find({
        userId,
        date: { $gte: dates[0], $lte: dates[dates.length - 1] },
        completed: true,
      });

      let totalCompleted = 0;

      const days = dates.map((date) => {
        const dayLogs = logs.filter((l) => l.date === date);
        const completed = dayLogs.length;
        totalCompleted += completed;
        const rate = totalHabits > 0 ? Math.round((completed / totalHabits) * 100) : 0;

        return {
          date,
          completed,
          total: totalHabits,
          rate,
        };
      });

      const totalPossible = totalHabits * dates.length;
      const monthlyCompletionRate =
        totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

      res.json({
        month: targetMonth + 1,
        year: targetYear,
        days,
        monthlyCompletionRate,
        totalCompleted,
        totalPossible,
      });
    } catch (error) {
      console.error("Monthly analytics error:", error);
      res.status(500).json({ error: "Failed to get monthly analytics" });
    }
  }
);

// GET /api/analytics/habits - Per-habit analytics
router.get(
  "/habits",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;

      const user = await User.findById(userId).populate("habits");
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      // Last 30 days
      const endDate = new Date();
      endDate.setHours(0, 0, 0, 0);
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 29);
      const startDateStr = formatDate(startDate);
      const endDateStr = formatDate(endDate);

      const logs = await HabitLog.find({
        userId,
        date: { $gte: startDateStr, $lte: endDateStr },
        completed: true,
      });

      const habitStats = user.habits.map((habit: any) => {
        const habitLogs = logs.filter(
          (l) => l.habitId.toString() === habit._id.toString()
        );
        const completionCount = habitLogs.length;
        const rate = Math.round((completionCount / 30) * 100);

        return {
          habitId: habit._id,
          title: habit.title,
          category: habit.category,
          difficulty: habit.difficulty,
          completionCount,
          completionRate: rate,
          xpEarned: habitLogs.reduce((sum, l) => sum + l.xpAwarded, 0),
        };
      });

      // Sort by completion rate descending
      habitStats.sort(
        (a: { completionRate: number }, b: { completionRate: number }) =>
          b.completionRate - a.completionRate
      );

      res.json({ habitStats, period: "30 days" });
    } catch (error) {
      console.error("Habit analytics error:", error);
      res.status(500).json({ error: "Failed to get habit analytics" });
    }
  }
);

// GET /api/analytics/overview - Dashboard overview stats
router.get(
  "/overview",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;

      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const today = formatDate(new Date());
      const totalHabits = user.habits.length;

      // Today's completions
      const todayCompleted = await HabitLog.countDocuments({
        userId,
        date: today,
        completed: true,
      });

      // This week completions
      const dayOfWeek = new Date().getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = new Date();
      monday.setDate(new Date().getDate() + mondayOffset);
      monday.setHours(0, 0, 0, 0);
      const mondayStr = formatDate(monday);

      const weekCompleted = await HabitLog.countDocuments({
        userId,
        date: { $gte: mondayStr, $lte: today },
        completed: true,
      });

      // Last week completions for comparison
      const lastMonday = new Date(monday);
      lastMonday.setDate(lastMonday.getDate() - 7);
      const lastSunday = new Date(monday);
      lastSunday.setDate(lastSunday.getDate() - 1);

      const lastWeekCompleted = await HabitLog.countDocuments({
        userId,
        date: { $gte: formatDate(lastMonday), $lte: formatDate(lastSunday) },
        completed: true,
      });

      // Total XP earned
      const xpResult = await HabitLog.aggregate([
        { $match: { userId: user._id, completed: true } },
        { $group: { _id: null, totalXp: { $sum: "$xpAwarded" } } },
      ]);
      const totalXpEarned = xpResult.length > 0 ? xpResult[0].totalXp : 0;

      // Total completions
      const totalCompletions = await HabitLog.countDocuments({
        userId,
        completed: true,
      });

      res.json({
        todayCompleted,
        todayTotal: totalHabits,
        todayRate: totalHabits > 0 ? Math.round((todayCompleted / totalHabits) * 100) : 0,
        weekCompleted,
        weekTotal: totalHabits * 7,
        weekRate:
          totalHabits > 0
            ? Math.round((weekCompleted / (totalHabits * 7)) * 100)
            : 0,
        lastWeekCompleted,
        weekChange: weekCompleted - lastWeekCompleted,
        totalXpEarned,
        totalCompletions,
        level: user.level,
        xp: user.xp,
      });
    } catch (error) {
      console.error("Overview analytics error:", error);
      res.status(500).json({ error: "Failed to get overview" });
    }
  }
);

export default router;

