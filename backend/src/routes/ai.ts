import { Router, Response } from "express";
import PDFDocument from "pdfkit";
import User from "../models/User.js";
import HabitLog from "../models/HabitLog.js";
import SchedulePreferences from "../models/SchedulePreferences.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import {
  generateAISchedule,
  analyzeHabits,
  generateWeeklyReport,
  type WeeklyReportInput,
  type WeeklyReportResult,
} from "../services/aiService.js";

const router = Router();

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

// GET /api/ai/schedule - Generate AI schedule for user's habits
router.get(
  "/schedule",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;

      const user = await User.findById(userId).populate("habits");
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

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

      const habits = (user.habits as any[]).map((h) => ({
        _id: h._id.toString(),
        title: h.title,
        description: h.description,
        category: h.category,
        difficulty: h.difficulty,
      }));

      if (habits.length === 0) {
        res.json({
          schedule: [],
          message: "Add habits to your profile to generate a schedule.",
        });
        return;
      }

      const schedule = await generateAISchedule({
        habits,
        freeTimeSlots: prefs.freeTimeSlots,
        wakeTime: prefs.wakeTime,
        sleepTime: prefs.sleepTime,
        goals: prefs.goals,
        preferredDuration: prefs.preferredHabitDuration,
      });

      res.json({ schedule });
    } catch (error) {
      console.error("AI schedule error:", error);
      res.status(500).json({ error: "Failed to generate schedule" });
    }
  }
);

// GET /api/ai/analysis - Get AI habit analysis
router.get(
  "/analysis",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const period = (req.query.period as string) || "30"; // days

      const days = parseInt(period, 10) || 30;
      const endDate = new Date();
      endDate.setHours(0, 0, 0, 0);
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - days + 1);
      const startStr = formatDate(startDate);
      const endStr = formatDate(endDate);

      const user = await User.findById(userId).populate("habits");
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const logs = await HabitLog.find({
        userId,
        date: { $gte: startStr, $lte: endStr },
        completed: true,
      });

      const habitIds = (user.habits as any[]).map((h) => h._id.toString());
      const habitMap = new Map(
        (user.habits as any[]).map((h) => [h._id.toString(), h])
      );

      const completedByHabit = new Map<string, number>();
      for (const log of logs) {
        const id = log.habitId.toString();
        completedByHabit.set(id, (completedByHabit.get(id) || 0) + 1);
      }

      const completedHabits: Array<{
        title: string;
        category: string;
        count: number;
      }> = [];
      const missedHabits: Array<{
        title: string;
        category: string;
        missedCount: number;
      }> = [];

      for (const hid of habitIds) {
        const habit = habitMap.get(hid);
        if (!habit) continue;
        const count = completedByHabit.get(hid) || 0;
        if (count > 0) {
          completedHabits.push({
            title: habit.title,
            category: habit.category,
            count,
          });
        } else {
          missedHabits.push({
            title: habit.title,
            category: habit.category,
            missedCount: days,
          });
        }
      }

      // Streak: consecutive days (from today backwards) with >=50% habits done
      const userTotalHabits = (user.habits as any[]).length;
      let streak = 0;
      if (userTotalHabits > 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        for (let i = 0; i < 365; i++) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          const dateStr = formatDate(d);
          const dayCount = await HabitLog.countDocuments({
            userId,
            date: dateStr,
            completed: true,
          });
          const threshold = Math.ceil(userTotalHabits * 0.5);
          const dayCompleted = dayCount >= threshold;
          if (i === 0 && !dayCompleted) continue; // today not done yet, skip
          if (dayCompleted) {
            streak++;
          } else {
            break;
          }
        }
      }

      const analysis = await analyzeHabits({
        completedHabits,
        missedHabits,
        streak,
        totalCompletions: logs.length,
        period: `last ${days} days`,
      });

      res.json(analysis);
    } catch (error) {
      console.error("AI analysis error:", error);
      res.status(500).json({ error: "Failed to analyze habits" });
    }
  }
);

// --- Helper: gather all data needed for weekly report ---
async function gatherReportData(userId: string): Promise<WeeklyReportInput> {
  const user = await User.findById(userId).populate("habits");
  if (!user) throw new Error("User not found");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 30-day habit stats
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  const startStr30 = formatDate(thirtyDaysAgo);
  const endStr = formatDate(today);

  const logs30 = await HabitLog.find({
    userId,
    date: { $gte: startStr30, $lte: endStr },
    completed: true,
  });

  const habits = (user.habits as any[]).map((habit) => {
    const habitLogs = logs30.filter(
      (l) => l.habitId.toString() === habit._id.toString()
    );
    return {
      title: habit.title,
      category: habit.category,
      difficulty: habit.difficulty,
      completionCount: habitLogs.length,
      completionRate: Math.round((habitLogs.length / 30) * 100),
      xpEarned: habitLogs.reduce((s, l) => s + l.xpAwarded, 0),
    };
  });

  // Weekly data (Mon-Sun)
  const dayOfWeek = today.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dates: string[] = [];
  const cur = new Date(monday);
  while (cur <= sunday) {
    dates.push(formatDate(cur));
    cur.setDate(cur.getDate() + 1);
  }

  const logsWeek = await HabitLog.find({
    userId,
    date: { $gte: dates[0], $lte: dates[dates.length - 1] },
    completed: true,
  });

  const totalHabits = (user.habits as any[]).length;
  let totalCompleted = 0;
  const days = dates.map((date, i) => {
    const dayLogs = logsWeek.filter((l) => l.date === date);
    const completed = dayLogs.length;
    totalCompleted += completed;
    return {
      date,
      day: dayNames[i],
      completed,
      total: totalHabits,
      rate: totalHabits > 0 ? Math.round((completed / totalHabits) * 100) : 0,
    };
  });

  const totalPossible = totalHabits * 7;
  const weeklyCompletionRate =
    totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

  // Streak — batch query: get per-day counts for the last 365 days in one aggregation
  let streak = 0;
  let longestStreak = 0;
  const totalCompletions = await HabitLog.countDocuments({ userId, completed: true });

  if (totalHabits > 0) {
    const yearAgo = new Date(today);
    yearAgo.setDate(yearAgo.getDate() - 364);
    const yearAgoStr = formatDate(yearAgo);

    const dailyCounts = await HabitLog.aggregate([
      { $match: { userId: user._id, completed: true, date: { $gte: yearAgoStr, $lte: endStr } } },
      { $group: { _id: "$date", count: { $sum: 1 } } },
    ]);
    const countMap = new Map<string, number>(dailyCounts.map((d: any) => [d._id, d.count]));
    const threshold = Math.ceil(totalHabits * 0.5);

    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = formatDate(d);
      const dayCount = countMap.get(dateStr) || 0;
      if (i === 0 && dayCount < threshold) continue;
      if (dayCount >= threshold) {
        streak++;
      } else {
        break;
      }
    }
    longestStreak = streak;
  }

  return {
    userName: user.name,
    habits,
    weeklyCompletion: {
      days,
      weeklyCompletionRate,
      totalCompleted,
      totalPossible,
    },
    streak: { currentStreak: streak, longestStreak, totalCompletions },
    level: user.level,
    xp: user.xp,
    period: `${dates[0]} to ${dates[dates.length - 1]}`,
  };
}

// GET /api/ai/weekly-report - JSON report for on-screen display
router.get(
  "/weekly-report",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const data = await gatherReportData(req.userId!);
      const report = await generateWeeklyReport(data);
      res.json(report);
    } catch (error: any) {
      console.error("Weekly report error:", error);
      if (error.message === "User not found") {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.status(500).json({ error: "Failed to generate weekly report" });
    }
  }
);

// GET /api/ai/weekly-report/pdf - Download PDF report
router.get(
  "/weekly-report/pdf",
  authMiddleware,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const data = await gatherReportData(req.userId!);
      const report = await generateWeeklyReport(data);

      const doc = new PDFDocument({ size: "A4", margin: 50 });
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="weekly-report-${report.periodLabel.replace(/\s+/g, "-")}.pdf"`
      );
      doc.pipe(res);

      const gold = "#b8960c";
      const dark = "#1a1a1a";
      const muted = "#6b6b6b";
      const green = "#16a34a";
      const red = "#dc2626";
      const pageWidth = doc.page.width - 100;

      // --- Header ---
      doc.fontSize(26).fillColor(gold).text("Atomic Habits", { continued: true });
      doc.fontSize(26).fillColor(dark).text(" Weekly Report");
      doc.moveDown(0.3);
      doc.fontSize(10).fillColor(muted).text(`Generated for ${report.userName} · ${report.periodLabel}`);
      doc.moveDown(0.2);
      doc
        .strokeColor("#e0d6c2")
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(50 + pageWidth, doc.y)
        .stroke();
      doc.moveDown(0.8);

      // --- Overall Score ---
      const scoreColor = report.overallScore >= 70 ? green : report.overallScore >= 40 ? gold : red;
      doc.fontSize(14).fillColor(dark).text("Overall Score", { continued: false });
      doc.moveDown(0.2);
      doc.fontSize(36).fillColor(scoreColor).text(`${report.overallScore}%`, { continued: true });
      doc.fontSize(12).fillColor(muted).text("  weekly completion", { baseline: "bottom" } as any);
      doc.moveDown(0.5);
      doc.fontSize(11).fillColor(dark).text(report.summaryParagraph, { width: pageWidth, lineGap: 2 });
      doc.moveDown(1);

      // --- Streak Analysis ---
      doc.fontSize(14).fillColor(gold).text("Streak Analysis");
      doc.moveDown(0.3);
      doc.fontSize(11).fillColor(dark).text(report.streakAnalysis, { width: pageWidth, lineGap: 2 });
      doc.moveDown(0.3);
      doc
        .fontSize(10)
        .fillColor(muted)
        .text(
          `Current: ${data.streak.currentStreak} days  ·  Longest: ${data.streak.longestStreak} days  ·  Total completions: ${data.streak.totalCompletions}`
        );
      doc.moveDown(1);

      // --- Weekly Chart (text-based) ---
      doc.fontSize(14).fillColor(gold).text("Daily Completion This Week");
      doc.moveDown(0.4);
      for (const d of report.weeklyCompletionData) {
        const barLen = Math.round((d.rate / 100) * 30);
        const bar = "█".repeat(barLen) + "░".repeat(30 - barLen);
        doc.fontSize(10).fillColor(dark).text(`${d.day}  ${bar}  ${d.rate}%`, { width: pageWidth });
      }
      doc.moveDown(1);

      // --- Performance Breakdown ---
      doc.fontSize(14).fillColor(gold).text("Habit Performance Breakdown");
      doc.moveDown(0.4);
      for (const h of report.performanceBreakdown) {
        const ratingColor = h.rating === "Excellent" ? green : h.rating === "Good" ? gold : red;
        doc.fontSize(11).fillColor(dark).text(`${h.habitTitle}`, { continued: true });
        doc.fontSize(9).fillColor(muted).text(`  (${h.category})`, { continued: false });
        doc.fontSize(10).fillColor(ratingColor).text(`${h.completionRate}% — ${h.rating}`);
        doc.fontSize(9).fillColor(muted).text(h.insight, { width: pageWidth });
        doc.moveDown(0.4);
      }
      doc.moveDown(0.5);

      // --- Category Breakdown ---
      if (report.categoryBreakdown.length > 0) {
        doc.fontSize(14).fillColor(gold).text("Category Breakdown");
        doc.moveDown(0.3);
        for (const c of report.categoryBreakdown) {
          doc
            .fontSize(10)
            .fillColor(dark)
            .text(`${c.category.charAt(0).toUpperCase() + c.category.slice(1)}: ${c.avgRate}% — ${c.verdict}`, { width: pageWidth });
        }
        doc.moveDown(1);
      }

      // --- Strengths & Areas to Improve ---
      doc.fontSize(14).fillColor(green).text("Top Strengths");
      doc.moveDown(0.3);
      for (const s of report.topStrengths) {
        doc.fontSize(10).fillColor(dark).text(`  ✓  ${s}`, { width: pageWidth });
      }
      doc.moveDown(0.8);

      doc.fontSize(14).fillColor(red).text("Areas to Improve");
      doc.moveDown(0.3);
      for (const a of report.areasToImprove) {
        doc.fontSize(10).fillColor(dark).text(`  ✗  ${a}`, { width: pageWidth });
      }
      doc.moveDown(1);

      // --- Improvement Tips ---
      doc.fontSize(14).fillColor(gold).text("Improvement Tips (Atomic Habits)");
      doc.moveDown(0.4);
      report.improvementTips.forEach((t, i) => {
        doc.fontSize(11).fillColor(dark).text(`${i + 1}. ${t.tip}`, { width: pageWidth });
        doc.fontSize(9).fillColor(muted).text(`   ${t.reason}`, { width: pageWidth, lineGap: 1 });
        doc.moveDown(0.3);
      });
      doc.moveDown(0.8);

      // --- Motivational Closing ---
      doc
        .strokeColor("#e0d6c2")
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(50 + pageWidth, doc.y)
        .stroke();
      doc.moveDown(0.5);
      doc.fontSize(12).fillColor(gold).text(`"${report.motivationalClosing}"`, {
        width: pageWidth,
        align: "center",
      });
      doc.moveDown(0.5);
      doc.fontSize(8).fillColor(muted).text(
        `Level ${data.level} · ${data.xp} XP · Report generated ${new Date().toLocaleDateString()}`,
        { width: pageWidth, align: "center" }
      );

      doc.end();
    } catch (error: any) {
      console.error("Weekly report PDF error:", error);
      if (error.message === "User not found") {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.status(500).json({ error: "Failed to generate PDF report" });
    }
  }
);

export default router;
