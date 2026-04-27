/**
 * AI Service - Handles AI-powered schedule generation and habit analysis.
 * Uses OpenAI when API key is set, otherwise falls back to rule-based logic.
 * Run: npm install (includes openai package)
 */

import OpenAI from "openai";
import type { ITimeSlot } from "../models/SchedulePreferences.js";

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

export interface HabitWithSchedule {
  habitId: string;
  title: string;
  category: string;
  difficulty: string;
  durationMinutes: number;
  scheduledTime: string; // "09:00" or "09:00-09:15"
  timeSlotLabel?: string;
  tip?: string;
}

export interface ScheduleGenerationInput {
  habits: Array<{
    _id: string;
    title: string;
    description?: string;
    category: string;
    difficulty: string;
  }>;
  freeTimeSlots: ITimeSlot[];
  wakeTime: string;
  sleepTime: string;
  goals: string[];
  preferredDuration: number;
}

export async function generateAISchedule(
  input: ScheduleGenerationInput
): Promise<HabitWithSchedule[]> {
  if (openai && input.habits.length > 0) {
    try {
      const prompt = buildSchedulePrompt(input);
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an expert habit coach based on James Clear's Atomic Habits.
Your task is to create a personalized daily schedule that:
1. Fits habits into the user's free time slots
2. Prioritizes habits by difficulty (easy first to build momentum)
3. Considers habit stacking (pair easy habits together)
4. Avoids burnout - space difficult habits
5. Returns ONLY valid JSON array, no markdown or extra text`,
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });

      const content = completion.choices[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content) as { schedule?: HabitWithSchedule[] };
        if (parsed.schedule && Array.isArray(parsed.schedule)) {
          return parsed.schedule;
        }
      }
    } catch (err) {
      console.warn("AI schedule generation failed, using fallback:", err);
    }
  }

  return generateRuleBasedSchedule(input);
}

function buildSchedulePrompt(input: ScheduleGenerationInput): string {
  const habitsJson = JSON.stringify(
    input.habits.map((h) => ({
      id: h._id,
      title: h.title,
      category: h.category,
      difficulty: h.difficulty,
      description: h.description || "",
    })),
    null,
    2
  );
  const slotsJson = JSON.stringify(input.freeTimeSlots, null, 2);

  return `Create a personalized habit schedule.

Habits:
${habitsJson}

User's free time slots:
${slotsJson}

Wake time: ${input.wakeTime}
Sleep time: ${input.sleepTime}
Goals: ${input.goals.join(", ")}
Preferred duration per habit: ${input.preferredDuration} minutes

Return a JSON object with a "schedule" array. Each item:
{
  "habitId": "habit _id",
  "title": "habit title",
  "category": "category",
  "difficulty": "easy|medium|hard",
  "durationMinutes": number,
  "scheduledTime": "HH:MM" or "HH:MM-HH:MM",
  "timeSlotLabel": "slot label",
  "tip": "short Atomic Habits tip (optional)"
}`;
}

function generateRuleBasedSchedule(
  input: ScheduleGenerationInput
): HabitWithSchedule[] {
  const { habits, freeTimeSlots, preferredDuration } = input;
  if (habits.length === 0 || freeTimeSlots.length === 0) {
    return [];
  }

  // Sort: easy first, then medium, then hard
  const sorted = [...habits].sort((a, b) => {
    const order = { easy: 0, medium: 1, hard: 2 };
    return (order[a.difficulty as keyof typeof order] ?? 0) - (order[b.difficulty as keyof typeof order] ?? 0);
  });

  const result: HabitWithSchedule[] = [];
  let slotIndex = 0;
  let currentMinute = 0;

  for (const habit of sorted) {
    const slot = freeTimeSlots[slotIndex % freeTimeSlots.length];
    const [startH, startM] = slot.start.split(":").map(Number);
    const [endH, endM] = slot.end.split(":").map(Number);
    const slotStartMinutes = startH * 60 + startM;
    const slotEndMinutes = endH * 60 + endM;
    const slotDuration = slotEndMinutes - slotStartMinutes;

    const duration = Math.min(preferredDuration, slotDuration, 30);
    let scheduledStart = slotStartMinutes + currentMinute;

    if (scheduledStart + duration > slotEndMinutes) {
      slotIndex++;
      currentMinute = 0;
      const nextSlot = freeTimeSlots[slotIndex % freeTimeSlots.length];
      const [nH, nM] = nextSlot.start.split(":").map(Number);
      scheduledStart = nH * 60 + nM;
    }

    const h = Math.floor(scheduledStart / 60);
    const m = scheduledStart % 60;
    const timeStr = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    const endMins = scheduledStart + duration;
    const endTimeStr = `${String(Math.floor(endMins / 60)).padStart(2, "0")}:${String(endMins % 60).padStart(2, "0")}`;

    result.push({
      habitId: habit._id.toString(),
      title: habit.title,
      category: habit.category,
      difficulty: habit.difficulty,
      durationMinutes: duration,
      scheduledTime: `${timeStr}-${endTimeStr}`,
      timeSlotLabel: slot.label,
      tip: habit.difficulty === "hard" ? "Start with 2 minutes - Atomic Habits suggests making it easy first." : undefined,
    });

    currentMinute += duration + 5; // 5 min buffer
  }

  return result;
}

// --- AI Habit Analysis ---

export interface HabitAnalysisInput {
  completedHabits: Array<{ title: string; category: string; count: number }>;
  missedHabits: Array<{ title: string; category: string; missedCount: number }>;
  streak: number;
  totalCompletions: number;
  period: string; // "last 7 days", "last 30 days"
}

export interface HabitAnalysisResult {
  summary: string;
  patterns: string[];
  recommendations: string[];
  motivationalTip: string;
}

export async function analyzeHabits(
  input: HabitAnalysisInput
): Promise<HabitAnalysisResult> {
  if (openai) {
    try {
      const prompt = `Analyze this user's habit tracking data and provide behavioral insights.

Completed habits (with count in period):
${JSON.stringify(input.completedHabits, null, 2)}

Missed or inconsistent habits:
${JSON.stringify(input.missedHabits, null, 2)}

Streak: ${input.streak} days
Total completions: ${input.totalCompletions}
Period: ${input.period}

Return a JSON object with:
- "summary": 2-3 sentence overview of their performance
- "patterns": array of 2-4 observed behavioral patterns
- "recommendations": array of 2-4 actionable tips based on Atomic Habits principles
- "motivationalTip": one short motivational sentence (1% better theme)`;
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a habit coach trained on Atomic Habits by James Clear. Be encouraging and specific. Return only valid JSON.",
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });

      const content = completion.choices[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        if (parsed.summary && parsed.recommendations) {
          return {
            summary: parsed.summary,
            patterns: Array.isArray(parsed.patterns) ? parsed.patterns : [],
            recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
            motivationalTip: parsed.motivationalTip || "You're 1% better every day you show up.",
          };
        }
      }
    } catch (err) {
      console.warn("AI habit analysis failed, using fallback:", err);
    }
  }

  return generateRuleBasedAnalysis(input);
}

// --- Weekly Report Generation ---

export interface WeeklyReportInput {
  userName: string;
  habits: Array<{
    title: string;
    category: string;
    difficulty: string;
    completionCount: number;
    completionRate: number;
    xpEarned: number;
  }>;
  weeklyCompletion: {
    days: Array<{ date: string; day: string; completed: number; total: number; rate: number }>;
    weeklyCompletionRate: number;
    totalCompleted: number;
    totalPossible: number;
  };
  streak: { currentStreak: number; longestStreak: number; totalCompletions: number };
  level: number;
  xp: number;
  period: string;
}

export interface WeeklyReportResult {
  title: string;
  generatedAt: string;
  userName: string;
  periodLabel: string;
  overallScore: number;
  summaryParagraph: string;
  performanceBreakdown: Array<{
    habitTitle: string;
    category: string;
    completionRate: number;
    rating: string;
    insight: string;
  }>;
  streakAnalysis: string;
  categoryBreakdown: Array<{ category: string; avgRate: number; verdict: string }>;
  topStrengths: string[];
  areasToImprove: string[];
  improvementTips: Array<{ tip: string; reason: string }>;
  weeklyCompletionData: Array<{ day: string; rate: number }>;
  motivationalClosing: string;
}

export async function generateWeeklyReport(
  input: WeeklyReportInput
): Promise<WeeklyReportResult> {
  const now = new Date();
  const base: Partial<WeeklyReportResult> = {
    title: "Weekly Habit Report",
    generatedAt: now.toISOString(),
    userName: input.userName,
    periodLabel: input.period,
    weeklyCompletionData: input.weeklyCompletion.days.map((d) => ({ day: d.day, rate: d.rate })),
  };

  if (openai && input.habits.length > 0) {
    try {
      const prompt = `Generate a comprehensive weekly habit report for "${input.userName}".

User data:
- Level: ${input.level}, XP: ${input.xp}
- Current streak: ${input.streak.currentStreak} days, Longest: ${input.streak.longestStreak}, Total completions: ${input.streak.totalCompletions}
- Weekly completion rate: ${input.weeklyCompletion.weeklyCompletionRate}%
- Period: ${input.period}

Per-habit stats (last 30 days):
${JSON.stringify(input.habits, null, 2)}

Daily completion rates this week:
${JSON.stringify(input.weeklyCompletion.days.map((d) => ({ day: d.day, date: d.date, rate: d.rate, completed: d.completed, total: d.total })), null, 2)}

Return a JSON object:
{
  "overallScore": number (0-100, overall performance grade),
  "summaryParagraph": "2-4 sentence executive summary of the week",
  "performanceBreakdown": [{ "habitTitle": "", "category": "", "completionRate": number, "rating": "Excellent|Good|Needs Work|Critical", "insight": "1 sentence" }],
  "streakAnalysis": "1-2 sentences about streak behavior",
  "categoryBreakdown": [{ "category": "", "avgRate": number, "verdict": "1 sentence" }],
  "topStrengths": ["strength 1", "strength 2"],
  "areasToImprove": ["area 1", "area 2"],
  "improvementTips": [{ "tip": "actionable tip", "reason": "why, referencing Atomic Habits principles" }] (3-5 tips),
  "motivationalClosing": "1-2 sentence motivational closing referencing 1% improvement / Atomic Habits"
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are an expert habit coach trained on James Clear's Atomic Habits. Generate detailed, personalized, encouraging weekly reports. Return only valid JSON.",
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });

      const content = completion.choices[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        return { ...base, ...parsed } as WeeklyReportResult;
      }
    } catch (err) {
      console.warn("AI weekly report generation failed, using fallback:", err);
    }
  }

  return generateRuleBasedReport(input, base);
}

function generateRuleBasedReport(
  input: WeeklyReportInput,
  base: Partial<WeeklyReportResult>
): WeeklyReportResult {
  const sorted = [...input.habits].sort((a, b) => b.completionRate - a.completionRate);
  const overallScore = input.weeklyCompletion.weeklyCompletionRate;

  const performanceBreakdown = sorted.map((h) => ({
    habitTitle: h.title,
    category: h.category,
    completionRate: h.completionRate,
    rating: h.completionRate >= 80 ? "Excellent" : h.completionRate >= 50 ? "Good" : h.completionRate >= 20 ? "Needs Work" : "Critical",
    insight:
      h.completionRate >= 80
        ? "Strong consistency — keep it up!"
        : h.completionRate >= 50
        ? "Decent progress, but there is room to improve."
        : "Consider reducing the friction to make this habit easier to start.",
  }));

  const categoryMap = new Map<string, number[]>();
  for (const h of input.habits) {
    const arr = categoryMap.get(h.category) || [];
    arr.push(h.completionRate);
    categoryMap.set(h.category, arr);
  }
  const categoryBreakdown = Array.from(categoryMap.entries()).map(([cat, rates]) => {
    const avg = Math.round(rates.reduce((s, r) => s + r, 0) / rates.length);
    return {
      category: cat,
      avgRate: avg,
      verdict: avg >= 70 ? `${cat} habits are on track.` : `${cat} habits need more attention.`,
    };
  });

  const topStrengths = sorted
    .filter((h) => h.completionRate >= 60)
    .slice(0, 3)
    .map((h) => `${h.title} (${h.completionRate}% completion)`);
  if (topStrengths.length === 0) topStrengths.push("You're building awareness by tracking — that's step one!");

  const areasToImprove = sorted
    .filter((h) => h.completionRate < 50)
    .slice(0, 3)
    .map((h) => `${h.title} (${h.completionRate}% completion)`);
  if (areasToImprove.length === 0) areasToImprove.push("All habits are above 50% — great balance!");

  const improvementTips = [
    { tip: "Stack a weak habit onto a strong one", reason: "Habit stacking (Atomic Habits Ch.5) uses existing routines as cues for new behaviors." },
    { tip: "Use the Two-Minute Rule for low-completion habits", reason: "Making a habit trivially small removes the friction that prevents starting." },
    { tip: "Design your environment to support your habits", reason: "Environment design is the most powerful lever for behavior change (Atomic Habits Ch.6)." },
  ];
  if (input.streak.currentStreak === 0) {
    improvementTips.push({ tip: "Focus on not breaking the chain tomorrow", reason: "A single day of consistency restarts momentum and rebuilds identity." });
  }
  if (overallScore < 40) {
    improvementTips.push({ tip: "Reduce the number of habits temporarily", reason: "Focus on 2-3 keystone habits to rebuild consistency before expanding." });
  }

  const streakAnalysis =
    input.streak.currentStreak > 0
      ? `You're on a ${input.streak.currentStreak}-day streak (longest: ${input.streak.longestStreak}). Consistency compounds — keep showing up!`
      : `Your streak is at 0. Remember: every master was once a beginner. Start fresh tomorrow.`;

  const summaryParagraph =
    overallScore >= 70
      ? `Great week, ${input.userName}! With a ${overallScore}% weekly completion rate and ${input.weeklyCompletion.totalCompleted} total completions, you're building strong habits. Your ${input.streak.currentStreak}-day streak shows real commitment.`
      : overallScore >= 40
      ? `Solid effort this week, ${input.userName}. At ${overallScore}% completion rate, there's room to grow. Focus on the habits that matter most and use the tips below to level up.`
      : `This week was a challenge, ${input.userName}. Your ${overallScore}% completion rate means there's an opportunity to reset and focus. Remember: you don't have to be perfect — just 1% better.`;

  return {
    ...base,
    overallScore,
    summaryParagraph,
    performanceBreakdown,
    streakAnalysis,
    categoryBreakdown,
    topStrengths,
    areasToImprove,
    improvementTips,
    motivationalClosing: "You're 1% better every day you show up. Small habits, remarkable results.",
  } as WeeklyReportResult;
}

function generateRuleBasedAnalysis(
  input: HabitAnalysisInput
): HabitAnalysisResult {
  const topCompleted = input.completedHabits.slice(0, 2).map((h) => h.title);
  const topMissed = input.missedHabits.slice(0, 2).map((h) => h.title);
  const patterns: string[] = [];
  const recommendations: string[] = [];

  if (input.completedHabits.length > 0) {
    patterns.push(`You're consistent with: ${topCompleted.join(", ")}.`);
  }
  if (input.missedHabits.length > 0) {
    patterns.push(`${topMissed.join(", ")} need more attention.`);
  }
  if (input.streak >= 3) {
    patterns.push("You're building a solid streak - keep the momentum!");
  }

  if (input.missedHabits.length > 0) {
    recommendations.push("Try habit stacking: attach a missed habit to one you already do daily.");
    recommendations.push("Make it 2 minutes: reduce the barrier for difficult habits.");
  }
  recommendations.push("Track your environment - when do you succeed most?");
  recommendations.push("Celebrate small wins to reinforce the identity of someone who keeps habits.");

  const summary =
    input.completedHabits.length > 0
      ? `You completed ${input.completedHabits.reduce((s, h) => s + h.count, 0)} habits in the ${input.period}. ${
          input.streak > 0 ? `Your ${input.streak}-day streak shows commitment!` : ""
        }`
      : `Start small - even one habit completed is progress.`;

  return {
    summary,
    patterns: patterns.length > 0 ? patterns : ["Keep tracking to discover your patterns."],
    recommendations,
    motivationalTip: "1% better every day = 37x better in a year. You're on your way!",
  };
}
