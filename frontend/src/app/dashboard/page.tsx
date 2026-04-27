"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Check,
  ChevronRight,
  Flame,
  TrendingUp,
  Target,
  Zap,
  Trophy,
  Loader2,
  Plus,
  FileText,
  Download,
  X,
  Sparkles,
  TrendingDown,
  Award,
  Lightbulb,
  BarChart3,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuth } from "@/lib/auth-context";
import { trackingApi, analyticsApi, leaderboardApi, aiApi } from "@/lib/api";

// Types
interface TodayHabit {
  _id: string;
  title: string;
  description: string;
  difficulty: string;
  xpReward: number;
  category: string;
  completed: boolean;
  currentCount?: number;
  targetCount?: number;
}

interface WeekDay {
  date: string;
  day: string;
  completed: number;
  total: number;
  rate: number;
}

interface LeaderboardUser {
  rank: number;
  userId: string;
  name: string;
  level: number;
  xp: number;
  title: string;
  totalCompletions: number;
  badgeCount: number;
  isCurrentUser: boolean;
}

const categoryIcons: Record<string, string> = {
  fitness: "🏋️",
  health: "💪",
  learning: "📖",
  mindfulness: "🧘",
  productivity: "⚡",
  general: "✨",
};

// Donut Chart Component
function DonutChart({ percentage }: { percentage: number }) {
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;

  return (
    <div className="relative w-32 h-32">
      <svg className="w-full h-full donut-chart" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#e8e0d0" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#c9a962"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={strokeDasharray}
          className="donut-segment"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-display font-bold text-warm-900">{percentage}%</span>
        <span className="text-xs text-warm-500">Today</span>
      </div>
    </div>
  );
}

// Weekly Bar Chart Component
function WeeklyChart({ days }: { days: WeekDay[] }) {
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="flex items-end justify-between gap-2 h-24">
      {days.map((day) => (
        <div key={day.date} className="flex flex-col items-center gap-1 flex-1">
          <div className="w-full bg-cream-200 rounded-t-lg overflow-hidden" style={{ height: "80px" }}>
            <div
              className={`w-full rounded-t-lg transition-all duration-500 ${
                day.date === today
                  ? "bg-gradient-to-t from-gold-500 to-gold-400"
                  : day.rate > 0
                  ? "bg-gold-400/60"
                  : "bg-cream-300/50"
              }`}
              style={{
                height: `${Math.max(day.rate, 2)}%`,
                marginTop: `${100 - Math.max(day.rate, 2)}%`,
              }}
            />
          </div>
          <span className={`text-[10px] ${day.date === today ? "text-gold-600 font-semibold" : "text-warm-500"}`}>
            {day.day}
          </span>
        </div>
      ))}
    </div>
  );
}

// Habit Item Component
function HabitItem({
  habit,
  onComplete,
  isToggling,
}: {
  habit: TodayHabit;
  onComplete: (habit: TodayHabit) => void;
  isToggling: boolean;
}) {
  const icon = categoryIcons[habit.category] || "✨";
  const targetCount = habit.targetCount ?? 1;
  const currentCount = habit.currentCount ?? (habit.completed ? 1 : 0);
  const isMulti = targetCount > 1;
  const canComplete = !habit.completed && currentCount < targetCount;

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
        habit.completed ? "bg-cream-100" : "bg-white border border-cream-200 shadow-card"
      }`}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
          habit.completed ? "bg-cream-200" : "bg-gold-100"
        }`}
      >
        <span className="text-lg">{icon}</span>
      </div>
      <div className="flex-1">
        <h4
          className={`font-semibold text-sm ${
            habit.completed ? "text-warm-500 line-through" : "text-warm-900"
          }`}
        >
          {habit.title}
        </h4>
        <p className="text-xs text-warm-400 flex items-center gap-2">
          +{habit.xpReward} XP · {habit.difficulty}
          {isMulti && (
            <span className="text-gold-600 font-medium">
              {currentCount}/{targetCount}
            </span>
          )}
        </p>
      </div>
      <button
        onClick={() => onComplete(habit)}
        disabled={isToggling}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
          habit.completed
            ? "bg-green-500 text-white hover:bg-red-400"
            : canComplete
            ? "bg-cream-100 text-warm-400 hover:bg-gold-500 hover:text-white"
            : "bg-cream-100 text-warm-400"
        } ${isToggling ? "opacity-50" : ""}`}
      >
        {isToggling ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Check className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}

// Leaderboard Item Component
function LeaderboardItem({ user }: { user: LeaderboardUser }) {
  return (
    <div
      className={`flex items-center gap-3 py-2 ${
        user.isCurrentUser ? "bg-gold-50 -mx-2 px-2 rounded-xl" : ""
      }`}
    >
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold border-2 shadow-sm ${
          user.rank === 1
            ? "bg-gradient-to-br from-gold-400 to-gold-500 text-white border-gold-300"
            : user.rank === 2
            ? "bg-gradient-to-br from-cream-300 to-cream-400 text-warm-700 border-cream-200"
            : "bg-gradient-to-br from-cream-200 to-cream-300 text-warm-600 border-cream-200"
        }`}
      >
        {user.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1">
        <p className="font-semibold text-warm-900 text-sm">
          {user.name} {user.isCurrentUser && <span className="text-gold-500 text-xs">(You)</span>}
        </p>
        <p className="text-[10px] text-warm-400">{user.title || "Newcomer"} · Lvl {user.level}</p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold text-warm-900">{user.xp.toLocaleString()} XP</p>
        <p className="text-[10px] text-warm-400">{user.totalCompletions} done</p>
      </div>
    </div>
  );
}

// Weekly Report Types
interface WeeklyReport {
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

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 70
      ? "from-green-400 to-green-600"
      : score >= 40
      ? "from-gold-400 to-gold-600"
      : "from-red-400 to-red-600";
  const label = score >= 70 ? "Great" : score >= 40 ? "Good" : "Needs Work";
  return (
    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r ${color} text-white`}>
      <span className="text-2xl font-display font-bold">{score}%</span>
      <span className="text-sm font-medium opacity-90">{label}</span>
    </div>
  );
}

function RatingBadge({ rating }: { rating: string }) {
  const styles: Record<string, string> = {
    Excellent: "bg-green-100 text-green-700 border-green-200",
    Good: "bg-gold-100 text-gold-700 border-gold-200",
    "Needs Work": "bg-orange-100 text-orange-700 border-orange-200",
    Critical: "bg-red-100 text-red-700 border-red-200",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border ${styles[rating] || "bg-cream-100 text-warm-600 border-cream-200"}`}>
      {rating}
    </span>
  );
}

function MiniBar({ rate }: { rate: number }) {
  const color = rate >= 70 ? "bg-green-400" : rate >= 40 ? "bg-gold-400" : "bg-red-400";
  return (
    <div className="h-2 w-full bg-cream-200 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${rate}%` }} />
    </div>
  );
}

function WeeklyReportModal({
  report,
  onClose,
  onDownloadPdf,
  isDownloading,
}: {
  report: WeeklyReport;
  onClose: () => void;
  onDownloadPdf: () => void;
  isDownloading: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 backdrop-blur-sm overflow-y-auto py-8">
      <div className="bg-cream-50 rounded-3xl shadow-2xl w-full max-w-3xl mx-4 animate-fade-in">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white rounded-t-3xl border-b border-cream-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-display font-bold text-warm-900 text-lg">{report.title}</h2>
              <p className="text-xs text-warm-500">{report.periodLabel} · Generated {new Date(report.generatedAt).toLocaleDateString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onDownloadPdf}
              disabled={isDownloading}
              className="flex items-center gap-2 px-4 py-2 bg-gold-500 text-white rounded-xl text-sm font-medium hover:bg-gold-600 transition-colors disabled:opacity-50"
            >
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              PDF
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-cream-100 hover:bg-cream-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-warm-600" />
            </button>
          </div>
        </div>

        <div className="px-6 py-6 space-y-6">
          {/* Overall Score + Summary */}
          <div className="bg-white rounded-2xl p-5 border border-cream-200 shadow-card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-warm-500 mb-1">Overall Score</p>
                <ScoreBadge score={report.overallScore} />
              </div>
              <Sparkles className="w-6 h-6 text-gold-400" />
            </div>
            <p className="text-warm-700 text-sm leading-relaxed">{report.summaryParagraph}</p>
          </div>

          {/* Streak Analysis */}
          <div className="bg-white rounded-2xl p-5 border border-cream-200 shadow-card">
            <div className="flex items-center gap-2 mb-3">
              <Flame className="w-5 h-5 text-orange-500" />
              <h3 className="font-display font-semibold text-warm-900">Streak Analysis</h3>
            </div>
            <p className="text-warm-700 text-sm leading-relaxed">{report.streakAnalysis}</p>
          </div>

          {/* Daily Completion Chart */}
          <div className="bg-white rounded-2xl p-5 border border-cream-200 shadow-card">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-gold-500" />
              <h3 className="font-display font-semibold text-warm-900">Daily Completion</h3>
            </div>
            <div className="space-y-2">
              {report.weeklyCompletionData.map((d) => (
                <div key={d.day} className="flex items-center gap-3">
                  <span className="text-xs text-warm-500 w-8 text-right font-medium">{d.day}</span>
                  <div className="flex-1">
                    <MiniBar rate={d.rate} />
                  </div>
                  <span className="text-xs font-semibold text-warm-700 w-10 text-right">{d.rate}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Breakdown */}
          <div className="bg-white rounded-2xl p-5 border border-cream-200 shadow-card">
            <div className="flex items-center gap-2 mb-4">
              <Target className="w-5 h-5 text-gold-500" />
              <h3 className="font-display font-semibold text-warm-900">Habit Performance</h3>
            </div>
            <div className="space-y-3">
              {report.performanceBreakdown.map((h) => (
                <div key={h.habitTitle} className="bg-cream-50 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-warm-900">{h.habitTitle}</span>
                      <span className="text-[10px] text-warm-400">{h.category}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-warm-800">{h.completionRate}%</span>
                      <RatingBadge rating={h.rating} />
                    </div>
                  </div>
                  <MiniBar rate={h.completionRate} />
                  <p className="text-xs text-warm-500 mt-1">{h.insight}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Category Breakdown */}
          {report.categoryBreakdown.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-cream-200 shadow-card">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-5 h-5 text-gold-500" />
                <h3 className="font-display font-semibold text-warm-900">Category Breakdown</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {report.categoryBreakdown.map((c) => (
                  <div key={c.category} className="bg-cream-50 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-warm-800 capitalize">{c.category}</span>
                      <span className="text-sm font-bold text-warm-700">{c.avgRate}%</span>
                    </div>
                    <MiniBar rate={c.avgRate} />
                    <p className="text-xs text-warm-500 mt-1">{c.verdict}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Strengths & Areas to Improve */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-green-200 shadow-card">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-5 h-5 text-green-500" />
                <h3 className="font-display font-semibold text-warm-900">Strengths</h3>
              </div>
              <ul className="space-y-2">
                {report.topStrengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-warm-700">
                    <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-orange-200 shadow-card">
              <div className="flex items-center gap-2 mb-3">
                <TrendingDown className="w-5 h-5 text-orange-500" />
                <h3 className="font-display font-semibold text-warm-900">Areas to Improve</h3>
              </div>
              <ul className="space-y-2">
                {report.areasToImprove.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-warm-700">
                    <Target className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Improvement Tips */}
          <div className="bg-white rounded-2xl p-5 border border-cream-200 shadow-card">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-5 h-5 text-gold-500" />
              <h3 className="font-display font-semibold text-warm-900">Improvement Tips</h3>
            </div>
            <div className="space-y-3">
              {report.improvementTips.map((t, i) => (
                <div key={i} className="flex items-start gap-3 bg-gold-50 rounded-xl p-3 border border-gold-100">
                  <div className="w-7 h-7 rounded-lg bg-gold-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {i + 1}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-warm-900">{t.tip}</p>
                    <p className="text-xs text-warm-500 mt-0.5">{t.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Motivational Closing */}
          <div className="bg-gradient-to-r from-gold-400 to-gold-600 rounded-2xl p-5 text-center">
            <Award className="w-8 h-8 text-white/80 mx-auto mb-2" />
            <p className="text-white font-display text-lg font-semibold leading-relaxed">
              &ldquo;{report.motivationalClosing}&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const pathname = usePathname();
  const { user, token, refreshUser } = useAuth();

  // State
  const [todayHabits, setTodayHabits] = useState<TodayHabit[]>([]);
  const [weekData, setWeekData] = useState<WeekDay[]>([]);
  const [weeklyRate, setWeeklyRate] = useState(0);
  const [streak, setStreak] = useState({ currentStreak: 0, longestStreak: 0, totalCompletions: 0 });
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingHabit, setTogglingHabit] = useState<string | null>(null);
  const [xpToast, setXpToast] = useState<{
    show: boolean;
    amount: number;
    multiplier?: number;
    bonusXp?: number;
    newBadges?: Array<{ name: string; icon: string }>;
  }>({ show: false, amount: 0 });

  // Weekly Report state
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const completedToday = todayHabits.filter((h) => h.completed).length;
  const totalHabits = todayHabits.length;
  const completedUnits = todayHabits.reduce((s, h) => s + (h.currentCount ?? (h.completed ? 1 : 0)), 0);
  const totalUnits = todayHabits.reduce((s, h) => s + (h.targetCount ?? 1), 0);
  const todayRate = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  // Load dashboard data - use allSettled so one failure doesn't block others
  const loadData = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      setError(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [todayR, weeklyR, streakR, lbR] = await Promise.allSettled([
        trackingApi.getToday(token),
        analyticsApi.getWeekly(token),
        trackingApi.getStreak(token),
        leaderboardApi.getLeaderboard(token),
      ]);

      if (todayR.status === "fulfilled") {
        setTodayHabits(todayR.value.habits);
      }
      if (weeklyR.status === "fulfilled") {
        setWeekData(weeklyR.value.days);
        setWeeklyRate(weeklyR.value.weeklyCompletionRate);
      }
      if (streakR.status === "fulfilled") {
        setStreak(streakR.value);
      }
      if (lbR.status === "fulfilled") {
        setLeaderboard(lbR.value.leaderboard.slice(0, 5));
      }

      const failed = [todayR, weeklyR, streakR, lbR].filter((r) => r.status === "rejected");
      if (failed.length > 0) {
        setError("Some data failed to load. Check your connection.");
      }
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
      setError("Failed to load. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (pathname === "/dashboard") loadData();
  }, [pathname, loadData]);

  // Toggle habit completion
  const handleToggleHabit = async (habit: TodayHabit) => {
    if (!token || togglingHabit) return;

    setTogglingHabit(habit._id);

    try {
      if (habit.completed) {
        await trackingApi.uncompleteHabit(token, habit._id);
      } else {
        const result = await trackingApi.completeHabit(token, habit._id);
        if (result.xpEarned > 0) {
          setXpToast({
            show: true,
            amount: result.xpEarned,
            multiplier: (result as any).streakMultiplier,
            bonusXp: (result as any).streakBonusXp,
            newBadges: (result as any).newBadges,
          });
          setTimeout(
            () => setXpToast({ show: false, amount: 0 }),
            (result as any).newBadges?.length > 0 ? 4000 : 2500
          );
        }
      }

      // Optimistic update
      setTodayHabits((prev) =>
        prev.map((h) =>
          h._id === habit._id ? { ...h, completed: !h.completed } : h
        )
      );

      // Refresh user data for XP updates
      await refreshUser();

      // Reload streak & weekly data
      const [weeklyRes, streakRes] = await Promise.all([
        analyticsApi.getWeekly(token),
        trackingApi.getStreak(token),
      ]);
      setWeekData(weeklyRes.days);
      setWeeklyRate(weeklyRes.weeklyCompletionRate);
      setStreak(streakRes);
    } catch (error) {
      console.error("Failed to toggle habit:", error);
      // Revert optimistic update
      loadData();
    } finally {
      setTogglingHabit(null);
    }
  };

  const handleViewReport = async () => {
    if (!token) return;
    setReportLoading(true);
    setReportError(null);
    try {
      const report = await aiApi.getWeeklyReport(token);
      setWeeklyReport(report);
      setShowReport(true);
    } catch (err: any) {
      setReportError(err.message || "Failed to generate report");
    } finally {
      setReportLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!token) return;
    setPdfLoading(true);
    try {
      await aiApi.downloadWeeklyReportPdf(token);
    } catch (err: any) {
      setReportError(err.message || "Failed to download PDF");
    } finally {
      setPdfLoading(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Weekly Report Modal */}
      {showReport && weeklyReport && (
        <WeeklyReportModal
          report={weeklyReport}
          onClose={() => setShowReport(false)}
          onDownloadPdf={handleDownloadPdf}
          isDownloading={pdfLoading}
        />
      )}

      {/* XP Toast */}
      {xpToast.show && (
        <div className="fixed top-20 right-8 z-50 animate-slide-up space-y-2">
          <div className="bg-gold-500 text-white px-4 py-2 rounded-2xl shadow-warm-lg flex items-center gap-2">
            <Zap className="w-4 h-4" />
            <span className="font-semibold">+{xpToast.amount} XP!</span>
            {xpToast.multiplier && xpToast.multiplier > 1 && (
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
                {xpToast.multiplier}x streak
              </span>
            )}
          </div>
          {xpToast.bonusXp && xpToast.bonusXp > 0 && (
            <div className="bg-green-500 text-white px-4 py-2 rounded-2xl shadow-lg flex items-center gap-2">
              <Flame className="w-4 h-4" />
              <span className="font-semibold">
                +{xpToast.bonusXp} Streak Bonus!
              </span>
            </div>
          )}
          {xpToast.newBadges &&
            xpToast.newBadges.map((badge, i) => (
              <div
                key={i}
                className="bg-purple-500 text-white px-4 py-2 rounded-2xl shadow-lg flex items-center gap-2"
              >
                <span className="text-lg">{badge.icon}</span>
                <span className="font-semibold text-sm">
                  New Badge: {badge.name}
                </span>
              </div>
            ))}
        </div>
      )}

      <div className="animate-fade-in space-y-5">
        {error && (
          <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-2xl">
            <p className="text-amber-800 text-sm">{error}</p>
            <button
              onClick={() => loadData()}
              className="px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600"
            >
              Retry
            </button>
          </div>
        )}
        {/* Top Section */}
        <div className="flex gap-5">
          {/* Left Column */}
          <div className="flex-1 space-y-5">
            {/* Welcome Card */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-2xl font-display font-bold text-warm-900">
                    Welcome back, {user?.name?.split(" ")[0] || "there"}!
                  </h1>
                  <p className="text-warm-500 mt-1 flex items-center gap-2">
                    {streak.currentStreak > 0 ? (
                      <>
                        You&apos;re on a{" "}
                        <span className="font-semibold text-warm-700">
                          {streak.currentStreak}-day streak!
                        </span>{" "}
                        Keep going.
                        <Flame className="w-4 h-4 text-orange-500" />
                      </>
                    ) : (
                      <>Complete your habits to start a streak! 🔥</>
                    )}
                  </p>

                  {/* Progress bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-warm-400">
                        {completedToday}/{totalHabits} completed today
                      </span>
                      <span className="text-xs font-semibold text-warm-600">{todayRate}%</span>
                    </div>
                    <div className="h-3 bg-cream-200 rounded-full overflow-hidden w-64">
                      <div
                        className="h-full bg-gradient-to-r from-green-400 to-green-500 rounded-full transition-all duration-500"
                        style={{ width: `${todayRate}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Stats cards */}
                <div className="flex gap-3">
                  <div className="text-center px-4 py-2 bg-cream-50 rounded-2xl border border-cream-200">
                    <p className="text-2xl font-display font-bold text-gold-600">
                      {streak.currentStreak}
                    </p>
                    <p className="text-[10px] text-warm-500">Streak</p>
                  </div>
                  <div className="text-center px-4 py-2 bg-cream-50 rounded-2xl border border-cream-200">
                    <p className="text-2xl font-display font-bold text-gold-600">
                      {user?.level || 1}
                    </p>
                    <p className="text-[10px] text-warm-500">Level</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Today's Habits */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-display font-semibold text-warm-900">
                  Today&apos;s Habits
                </h2>
                <Link
                  href="/habits"
                  className="text-xs text-gold-600 hover:text-gold-700 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add habits
                </Link>
              </div>

              {todayHabits.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-14 h-14 bg-cream-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Target className="w-7 h-7 text-warm-400" />
                  </div>
                  <p className="text-warm-500 mb-3">
                    No habits added yet. Start by adding some!
                  </p>
                  <Link
                    href="/habits"
                    className="text-gold-600 hover:text-gold-700 font-medium"
                  >
                    Browse habits →
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayHabits.map((habit) => (
                    <HabitItem
                      key={habit._id}
                      habit={habit}
                      onComplete={handleToggleHabit}
                      isToggling={togglingHabit === habit._id}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Progress Overview */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-display font-semibold text-warm-900">
                  Weekly Progress
                </h2>
                <Link
                  href="/analytics"
                  className="text-xs text-warm-400 hover:text-gold-600 flex items-center gap-1"
                >
                  View all <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="bg-cream-50 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-warm-900">Last 7 Days</span>
                    <span className="text-xs text-warm-400 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {weeklyRate}%
                    </span>
                  </div>
                  <div className="w-10 h-10 bg-gold-500 rounded-xl flex items-center justify-center text-white font-bold text-xs text-center leading-tight">
                    {streak.currentStreak}
                    <br />
                    <span className="text-[7px]">days</span>
                  </div>
                </div>
                {weekData.length > 0 ? (
                  <WeeklyChart days={weekData} />
                ) : (
                  <div className="h-24 flex items-center justify-center text-warm-400 text-sm">
                    Complete habits to see your chart
                  </div>
                )}
                <div className="flex items-center justify-between mt-4 text-sm">
                  <div>
                    <p className="text-warm-500 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-green-500" />
                      <span className="font-semibold text-warm-900">
                        {streak.currentStreak} Days
                      </span>
                    </p>
                    <p className="text-xs text-warm-400">Current streak</p>
                  </div>
                  <div className="text-right">
                    <p className="text-warm-500 flex items-center gap-1 justify-end">
                      <span className="font-semibold text-warm-900">
                        {streak.totalCompletions}
                      </span>
                    </p>
                    <p className="text-xs text-warm-400">Total completions</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Weekly AI Report Card */}
            <div className="bg-gradient-to-br from-white to-cream-50 rounded-3xl p-5 shadow-card border border-cream-200 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-gold-100/40 to-transparent rounded-bl-full" />
              <div className="relative">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-sm">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-display font-semibold text-warm-900">
                      Weekly AI Report
                    </h2>
                    <p className="text-xs text-warm-400">
                      AI-powered performance analysis
                    </p>
                  </div>
                </div>

                <p className="text-sm text-warm-600 mb-4">
                  Get a detailed breakdown of your habits, streaks, and personalized improvement tips powered by AI.
                </p>

                {reportError && (
                  <p className="text-xs text-red-500 mb-3 bg-red-50 px-3 py-1.5 rounded-lg">
                    {reportError}
                  </p>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={handleViewReport}
                    disabled={reportLoading}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gold-500 text-white rounded-xl text-sm font-semibold hover:bg-gold-600 transition-all shadow-sm disabled:opacity-50"
                  >
                    {reportLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    {reportLoading ? "Generating..." : "View Report"}
                  </button>
                  <button
                    onClick={handleDownloadPdf}
                    disabled={pdfLoading}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-cream-300 text-warm-700 rounded-xl text-sm font-semibold hover:bg-cream-50 transition-all shadow-sm disabled:opacity-50"
                  >
                    {pdfLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    PDF
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="w-80 space-y-5">
            {/* Today's Consistency */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <h2 className="text-lg font-display font-semibold text-warm-900 mb-4">
                Today&apos;s Progress
              </h2>
              <div className="flex items-center justify-center mb-4">
                <DonutChart percentage={todayRate} />
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-warm-500">Completed</span>
                  <span className="font-semibold text-warm-900">{completedToday}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-warm-500">Remaining</span>
                  <span className="font-semibold text-warm-900">
                    {totalHabits - completedToday}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-warm-500">XP Today</span>
                  <span className="font-semibold text-gold-600">
                    +
                    {todayHabits.reduce(
                      (sum, h) =>
                        sum +
                        (h.currentCount ?? (h.completed ? 1 : 0)) * h.xpReward,
                      0
                    )}{" "}
                    XP
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-4 shadow-card border border-cream-200 text-center">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <Flame className="w-4 h-4 text-orange-500" />
                </div>
                <p className="text-lg font-display font-bold text-warm-900">
                  {streak.currentStreak}
                </p>
                <p className="text-[10px] text-warm-500">Day Streak</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-card border border-cream-200 text-center">
                <div className="w-8 h-8 bg-gold-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <Trophy className="w-4 h-4 text-gold-600" />
                </div>
                <p className="text-lg font-display font-bold text-warm-900">
                  {streak.longestStreak}
                </p>
                <p className="text-[10px] text-warm-500">Best Streak</p>
              </div>
            </div>

            {/* Ask the Book */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <h2 className="text-lg font-display font-semibold text-warm-900 mb-3">
                Ask the Book
              </h2>
              <div className="flex items-start gap-3">
                <div className="w-16 h-20 bg-cream-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <span className="text-2xl">📕</span>
                    <p className="text-[8px] text-warm-500 mt-1">
                      Atomic
                      <br />
                      Habits
                    </p>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm text-warm-600 mb-3">
                    Have a question about building habits?
                  </p>
                  <button className="w-full py-2 bg-cream-100 hover:bg-cream-200 text-warm-600 rounded-xl text-sm transition-colors">
                    Ask me anything...
                  </button>
                </div>
              </div>
            </div>

            {/* Leaderboard */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-display font-semibold text-warm-900">
                  Leaderboard
                </h2>
                <Link
                  href="/leaderboard"
                  className="text-xs text-warm-400 hover:text-gold-600 flex items-center gap-1"
                >
                  View all <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
              {leaderboard.length > 0 ? (
                <div className="divide-y divide-cream-100">
                  {leaderboard.map((lb) => (
                    <LeaderboardItem key={lb.userId} user={lb} />
                  ))}
                </div>
              ) : (
                <p className="text-center text-warm-400 text-sm py-4">
                  No leaderboard data yet
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

