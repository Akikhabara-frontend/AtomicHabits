"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  TrendingDown,
  Target,
  Flame,
  Trophy,
  Zap,
  BarChart3,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Lightbulb,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuth } from "@/lib/auth-context";
import { analyticsApi, trackingApi, aiApi } from "@/lib/api";

interface WeekDay {
  date: string;
  day: string;
  completed: number;
  total: number;
  rate: number;
}

interface MonthDay {
  date: string;
  completed: number;
  total: number;
  rate: number;
}

interface HabitStat {
  habitId: string;
  title: string;
  category: string;
  difficulty: string;
  completionCount: number;
  completionRate: number;
  xpEarned: number;
}

interface Overview {
  todayCompleted: number;
  todayTotal: number;
  todayRate: number;
  weekCompleted: number;
  weekTotal: number;
  weekRate: number;
  lastWeekCompleted: number;
  weekChange: number;
  totalXpEarned: number;
  totalCompletions: number;
  level: number;
  xp: number;
}

const CHART_COLORS = ["#c9a962", "#7cb578", "#e5a84b", "#8b7355", "#6b9bd2", "#d47c7c"];

const categoryIcons: Record<string, string> = {
  fitness: "🏋️",
  health: "💪",
  learning: "📖",
  mindfulness: "🧘",
  productivity: "⚡",
  general: "✨",
};

const difficultyColors: Record<string, string> = {
  easy: "bg-green-100 text-green-700",
  medium: "bg-yellow-100 text-yellow-700",
  hard: "bg-red-100 text-red-700",
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Stat Card
function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  trend,
  color = "gold",
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  subValue?: string;
  trend?: number;
  color?: string;
}) {
  const colorMap: Record<string, string> = {
    gold: "bg-gold-100 text-gold-600",
    green: "bg-green-100 text-green-600",
    orange: "bg-orange-100 text-orange-500",
    blue: "bg-blue-100 text-blue-600",
  };

  return (
    <div className="bg-white rounded-2xl p-5 shadow-card border border-cream-200">
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className="text-sm text-warm-500">{label}</span>
      </div>
      <p className="text-3xl font-display font-bold text-warm-900">{value}</p>
      <div className="flex items-center gap-2 mt-1">
        {trend !== undefined && (
          <span
            className={`flex items-center gap-0.5 text-xs font-medium ${
              trend >= 0 ? "text-green-600" : "text-red-500"
            }`}
          >
            {trend >= 0 ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            {trend >= 0 ? "+" : ""}
            {trend}
          </span>
        )}
        {subValue && <span className="text-xs text-warm-400">{subValue}</span>}
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { token } = useAuth();

  const [overview, setOverview] = useState<Overview | null>(null);
  const [weekData, setWeekData] = useState<WeekDay[]>([]);
  const [monthData, setMonthData] = useState<MonthDay[]>([]);
  const [habitStats, setHabitStats] = useState<HabitStat[]>([]);
  const [streak, setStreak] = useState({ currentStreak: 0, longestStreak: 0, totalCompletions: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [aiAnalysis, setAiAnalysis] = useState<{
    summary: string;
    patterns: string[];
    recommendations: string[];
    motivationalTip: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [analysisPeriod, setAnalysisPeriod] = useState(30);

  const loadData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const [overviewRes, weeklyRes, monthlyRes, habitRes, streakRes] = await Promise.all([
        analyticsApi.getOverview(token),
        analyticsApi.getWeekly(token),
        analyticsApi.getMonthly(token, selectedMonth + 1, selectedYear),
        analyticsApi.getHabitStats(token),
        trackingApi.getStreak(token),
      ]);

      setOverview(overviewRes);
      setWeekData(weeklyRes.days);
      setMonthData(monthlyRes.days);
      setHabitStats(habitRes.habitStats);
      setStreak(streakRes);
    } catch (error) {
      console.error("Failed to load analytics:", error);
    } finally {
      setIsLoading(false);
    }
  }, [token, selectedMonth, selectedYear]);

  const loadAiAnalysis = useCallback(async () => {
    if (!token) return;
    setAiLoading(true);
    try {
      const data = await aiApi.getAnalysis(token, analysisPeriod);
      setAiAnalysis(data);
    } catch {
      setAiAnalysis(null);
    } finally {
      setAiLoading(false);
    }
  }, [token, analysisPeriod]);

  useEffect(() => {
    if (token && !isLoading) loadAiAnalysis();
  }, [token, isLoading, loadAiAnalysis]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const prevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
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

  // Prepare pie chart data for categories
  const categoryData = habitStats.reduce(
    (acc: { name: string; value: number }[], stat) => {
      const existing = acc.find((a) => a.name === stat.category);
      if (existing) {
        existing.value += stat.completionCount;
      } else {
        acc.push({ name: stat.category, value: stat.completionCount });
      }
      return acc;
    },
    []
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-display font-bold text-warm-900 mb-1">
            Analytics & Monitoring
          </h1>
          <p className="text-warm-500">
            Deep dive into your habit performance and progress
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={Target}
            label="Today"
            value={`${overview?.todayCompleted || 0}/${overview?.todayTotal || 0}`}
            subValue={`${overview?.todayRate || 0}% completion`}
            color="gold"
          />
          <StatCard
            icon={Flame}
            label="Current Streak"
            value={`${streak.currentStreak} days`}
            subValue={`Best: ${streak.longestStreak} days`}
            color="orange"
          />
          <StatCard
            icon={Zap}
            label="Total XP"
            value={(overview?.totalXpEarned || 0).toLocaleString()}
            subValue={`Level ${overview?.level || 1}`}
            color="gold"
          />
          <StatCard
            icon={Trophy}
            label="Total Completions"
            value={streak.totalCompletions}
            trend={overview?.weekChange}
            subValue="vs last week"
            color="green"
          />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Weekly completion chart */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-cream-200">
            <h3 className="text-lg font-display font-semibold text-warm-900 mb-4">
              Weekly Completion Rate
            </h3>
            {weekData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={weekData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e0d0" />
                  <XAxis dataKey="day" stroke="#9a9080" fontSize={12} />
                  <YAxis stroke="#9a9080" fontSize={12} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e8e0d0",
                      borderRadius: "12px",
                      boxShadow: "0 4px 20px rgba(139,115,85,0.12)",
                    }}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    formatter={(value: any) => [`${value}%`, "Completion"]}
                  />
                  <Bar dataKey="rate" fill="#c9a962" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-warm-400">
                Complete habits to see your weekly chart
              </div>
            )}
          </div>

          {/* Monthly trend chart */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-cream-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-display font-semibold text-warm-900">
                Monthly Trend
              </h3>
              <div className="flex items-center gap-2">
                <button onClick={prevMonth} className="w-6 h-6 rounded bg-cream-100 hover:bg-cream-200 flex items-center justify-center">
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <span className="text-sm text-warm-600 font-medium">
                  {MONTH_NAMES[selectedMonth]} {selectedYear}
                </span>
                <button onClick={nextMonth} className="w-6 h-6 rounded bg-cream-100 hover:bg-cream-200 flex items-center justify-center">
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
            {monthData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={monthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e0d0" />
                  <XAxis
                    dataKey="date"
                    stroke="#9a9080"
                    fontSize={10}
                    tickFormatter={(v: string) => v.split("-")[2]}
                  />
                  <YAxis stroke="#9a9080" fontSize={12} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e8e0d0",
                      borderRadius: "12px",
                      boxShadow: "0 4px 20px rgba(139,115,85,0.12)",
                    }}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    formatter={(value: any) => [`${value}%`, "Completion"]}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    labelFormatter={(label: any) => {
                      const d = new Date(String(label) + "T12:00:00");
                      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="#c9a962"
                    strokeWidth={2}
                    dot={{ fill: "#c9a962", r: 3 }}
                    activeDot={{ r: 5, fill: "#c9a962" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-warm-400">
                No data for this month
              </div>
            )}
          </div>
        </div>

        {/* AI Habit Analysis */}
        <div className="bg-white rounded-3xl p-6 shadow-card border border-cream-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-gold-600" />
              </div>
              <div>
                <h3 className="text-lg font-display font-semibold text-warm-900">
                  AI Habit Analysis
                </h3>
                <p className="text-xs text-warm-500">Behavioral insights & Atomic Habits tips</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={analysisPeriod}
                onChange={(e) => setAnalysisPeriod(parseInt(e.target.value, 10))}
                className="text-sm px-3 py-1.5 bg-cream-50 border border-cream-200 rounded-lg"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
              </select>
              <button
                onClick={loadAiAnalysis}
                disabled={aiLoading}
                className="px-3 py-1.5 bg-gold-500 text-white rounded-lg text-sm font-medium hover:bg-gold-600 disabled:opacity-50"
              >
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Refresh"}
              </button>
            </div>
          </div>
          {aiLoading && !aiAnalysis ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
            </div>
          ) : aiAnalysis ? (
            <div className="space-y-4">
              <p className="text-warm-700">{aiAnalysis.summary}</p>
              {aiAnalysis.patterns.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-warm-900 mb-2">Patterns</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-warm-600">
                    {aiAnalysis.patterns.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <h4 className="text-sm font-semibold text-warm-900 mb-2">Recommendations</h4>
                <ul className="space-y-2">
                  {aiAnalysis.recommendations.map((r, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-sm text-warm-600 bg-cream-50 rounded-xl p-3"
                    >
                      <Lightbulb className="w-4 h-4 text-gold-500 flex-shrink-0 mt-0.5" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-3 border-t border-cream-200">
                <p className="text-gold-700 font-medium text-sm flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  {aiAnalysis.motivationalTip}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-warm-500 text-center py-8">
              Add habits and track them to get AI-powered insights.
            </p>
          )}
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Per-habit performance */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-card border border-cream-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-display font-semibold text-warm-900">
                Per-Habit Performance
              </h3>
              <span className="text-xs text-warm-400 bg-cream-100 px-3 py-1 rounded-full">
                Last 30 days
              </span>
            </div>

            {habitStats.length === 0 ? (
              <div className="text-center py-12 text-warm-400">
                <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p>Add habits and complete them to see performance data</p>
              </div>
            ) : (
              <div className="space-y-3">
                {habitStats.map((stat) => {
                  const icon = categoryIcons[stat.category] || "✨";
                  return (
                    <div
                      key={stat.habitId}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-cream-50 hover:bg-cream-100 transition-colors"
                    >
                      <span className="text-lg">{icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-warm-900 text-sm truncate">
                            {stat.title}
                          </p>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                              difficultyColors[stat.difficulty] || "bg-cream-200 text-warm-600"
                            }`}
                          >
                            {stat.difficulty}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-cream-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                stat.completionRate >= 70
                                  ? "bg-green-400"
                                  : stat.completionRate >= 40
                                  ? "bg-yellow-400"
                                  : "bg-red-400"
                              }`}
                              style={{ width: `${Math.min(stat.completionRate, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-warm-700 w-10 text-right">
                            {stat.completionRate}%
                          </span>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs font-semibold text-gold-600">
                          {stat.xpEarned} XP
                        </p>
                        <p className="text-[10px] text-warm-400">
                          {stat.completionCount} times
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Category breakdown */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-cream-200">
            <h3 className="text-lg font-display font-semibold text-warm-900 mb-4">
              Category Breakdown
            </h3>
            {categoryData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="value"
                      paddingAngle={2}
                    >
                      {categoryData.map((_entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e8e0d0",
                        borderRadius: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {categoryData.map((cat, index) => (
                    <div key={cat.name} className="flex items-center gap-2 text-sm">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                      />
                      <span className="text-warm-600 capitalize flex-1">{cat.name}</span>
                      <span className="font-semibold text-warm-900">{cat.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-warm-400 text-sm">
                Complete habits to see category data
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

