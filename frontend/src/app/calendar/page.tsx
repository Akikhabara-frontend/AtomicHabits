"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Flame,
  Loader2,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuth } from "@/lib/auth-context";
import { analyticsApi, trackingApi } from "@/lib/api";

interface DayData {
  date: string;
  completed: number;
  total: number;
  rate: number;
}

interface HabitWithCompletion {
  _id: string;
  title: string;
  description: string;
  difficulty: string;
  xpReward: number;
  category: string;
  completed: boolean;
}

const categoryIcons: Record<string, string> = {
  fitness: "🏋️",
  health: "💪",
  learning: "📖",
  mindfulness: "🧘",
  productivity: "⚡",
  general: "✨",
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getDateStr(d: Date): string {
  return d.toISOString().split("T")[0];
}

export default function CalendarPage() {
  const { token } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [monthData, setMonthData] = useState<DayData[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(getDateStr(new Date()));
  const [selectedDayHabits, setSelectedDayHabits] = useState<HabitWithCompletion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoadingHabits, setIsLoadingHabits] = useState(false);
  const [streak, setStreak] = useState({ currentStreak: 0, longestStreak: 0, totalCompletions: 0 });
  const [togglingHabit, setTogglingHabit] = useState<string | null>(null);

  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  const today = getDateStr(new Date());

  // Load monthly data - allSettled so one failure doesn't block
  const loadMonthData = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const [monthR, streakR] = await Promise.allSettled([
        analyticsApi.getMonthly(token, currentMonth + 1, currentYear),
        trackingApi.getStreak(token),
      ]);
      if (monthR.status === "fulfilled") setMonthData(monthR.value.days);
      if (streakR.status === "fulfilled") setStreak(streakR.value);
      if (monthR.status === "rejected" || streakR.status === "rejected") {
        setLoadError("Failed to load. Check your connection.");
      }
    } catch (error) {
      console.error("Failed to load month data:", error);
      setLoadError("Failed to load. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [token, currentMonth, currentYear]);

  useEffect(() => {
    loadMonthData();
  }, [loadMonthData]);

  // Load selected day habits
  const loadDayHabits = useCallback(async () => {
    if (!token || !selectedDate) {
      setIsLoadingHabits(false);
      return;
    }
    setIsLoadingHabits(true);
    try {
      // For today, use the today endpoint
      if (selectedDate === today) {
        const res = await trackingApi.getToday(token);
        setSelectedDayHabits(res.habits);
      } else {
        // For other days, get today habits (as template) and check logs
        const [todayRes, logsRes] = await Promise.all([
          trackingApi.getToday(token),
          trackingApi.getLogs(token, selectedDate, selectedDate),
        ]);
        const completedIds = new Set(
          (logsRes.logs as Array<{ habitId?: string; habitId_id?: string }>).map(
            (l: Record<string, unknown>) =>
              typeof l.habitId === "object" && l.habitId !== null
                ? (l.habitId as { _id: string })._id
                : (l.habitId as string)
          )
        );
        setSelectedDayHabits(
          todayRes.habits.map((h) => ({
            ...h,
            completed: completedIds.has(h._id),
          }))
        );
      }
    } catch (error) {
      console.error("Failed to load day habits:", error);
    } finally {
      setIsLoadingHabits(false);
    }
  }, [token, selectedDate, today]);

  useEffect(() => {
    loadDayHabits();
  }, [loadDayHabits]);

  // Toggle habit for selected date
  const handleToggleHabit = async (habit: HabitWithCompletion) => {
    if (!token || togglingHabit) return;
    setTogglingHabit(habit._id);

    try {
      if (habit.completed) {
        await trackingApi.uncompleteHabit(token, habit._id, selectedDate);
      } else {
        await trackingApi.completeHabit(token, habit._id, selectedDate);
      }

      // Optimistic update
      setSelectedDayHabits((prev) =>
        prev.map((h) =>
          h._id === habit._id ? { ...h, completed: !h.completed } : h
        )
      );

      // Reload month data
      await loadMonthData();
    } catch (error) {
      console.error("Failed to toggle habit:", error);
      loadDayHabits();
    } finally {
      setTogglingHabit(null);
    }
  };

  // Navigation
  const goToPrevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(today);
  };

  // Calendar grid
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();

  // Monday = 0, Sunday = 6
  let startDay = firstDayOfMonth.getDay() - 1;
  if (startDay < 0) startDay = 6;

  const calendarDays: (DayData | null)[] = [];

  // Padding for days before the 1st
  for (let i = 0; i < startDay; i++) {
    calendarDays.push(null);
  }

  // Days of the month
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayData = monthData.find((md) => md.date === dateStr);
    calendarDays.push(
      dayData || { date: dateStr, completed: 0, total: 0, rate: 0 }
    );
  }

  // Get color based on completion rate
  const getDayColor = (rate: number): string => {
    if (rate === 0) return "bg-cream-100";
    if (rate < 30) return "bg-red-100";
    if (rate < 60) return "bg-yellow-100";
    if (rate < 100) return "bg-green-100";
    return "bg-green-200";
  };

  const getDayTextColor = (rate: number): string => {
    if (rate === 0) return "text-warm-500";
    if (rate < 30) return "text-red-600";
    if (rate < 60) return "text-yellow-700";
    return "text-green-700";
  };

  // Selected date info
  const selectedDayData = monthData.find((d) => d.date === selectedDate);
  const selectedDateObj = new Date(selectedDate + "T12:00:00");
  const selectedDateLabel = selectedDateObj.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-warm-900 mb-1">
              Calendar View
            </h1>
            <p className="text-warm-500">
              Track your habit consistency day by day
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-orange-50 border border-orange-200 rounded-2xl">
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="text-orange-700 text-sm font-medium">
                {streak.currentStreak} day streak
              </span>
            </div>
            <button
              onClick={goToToday}
              className="px-4 py-2 bg-gold-100 border border-gold-200 rounded-2xl text-gold-700 text-sm font-medium hover:bg-gold-200 transition-colors"
            >
              Today
            </button>
          </div>
        </div>

        {loadError && (
          <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-2xl">
            <p className="text-amber-800 text-sm">{loadError}</p>
            <button
              onClick={() => loadMonthData()}
              className="px-4 py-2 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600"
            >
              Retry
            </button>
          </div>
        )}

        <div className="flex gap-5">
          {/* Calendar */}
          <div className="flex-1 bg-white rounded-3xl p-6 shadow-card border border-cream-200">
            {/* Month navigation */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={goToPrevMonth}
                className="w-8 h-8 rounded-lg bg-cream-100 hover:bg-cream-200 flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-warm-600" />
              </button>
              <h2 className="text-xl font-display font-bold text-warm-900">
                {MONTH_NAMES[currentMonth]} {currentYear}
              </h2>
              <button
                onClick={goToNextMonth}
                className="w-8 h-8 rounded-lg bg-cream-100 hover:bg-cream-200 flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4 text-warm-600" />
              </button>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
              </div>
            ) : (
              <>
                {/* Day headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {DAY_NAMES.map((day) => (
                    <div
                      key={day}
                      className="text-center text-xs font-medium text-warm-400 py-2"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar grid */}
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((dayData, idx) => {
                    if (!dayData) {
                      return <div key={`empty-${idx}`} className="aspect-square" />;
                    }

                    const isToday = dayData.date === today;
                    const isSelected = dayData.date === selectedDate;
                    const isFuture = dayData.date > today;
                    const dayNum = parseInt(dayData.date.split("-")[2]);

                    return (
                      <button
                        key={dayData.date}
                        onClick={() => setSelectedDate(dayData.date)}
                        className={`
                          aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all text-sm relative
                          ${isSelected ? "ring-2 ring-gold-500 ring-offset-1" : ""}
                          ${isToday ? "border-2 border-gold-400" : ""}
                          ${isFuture ? "opacity-40" : ""}
                          ${!isFuture && !isSelected ? "hover:ring-1 hover:ring-cream-400" : ""}
                          ${getDayColor(dayData.rate)}
                        `}
                      >
                        <span
                          className={`font-medium ${
                            isToday ? "text-gold-600" : getDayTextColor(dayData.rate)
                          }`}
                        >
                          {dayNum}
                        </span>
                        {dayData.completed > 0 && !isFuture && (
                          <span className="text-[9px] font-medium text-green-600">
                            {dayData.completed}/{dayData.total}
                          </span>
                        )}
                        {dayData.rate === 100 && !isFuture && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-cream-200">
                  <span className="text-xs text-warm-400">Completion:</span>
                  <div className="flex items-center gap-1">
                    <div className="w-4 h-4 rounded bg-cream-100" />
                    <span className="text-[10px] text-warm-400">0%</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-4 h-4 rounded bg-red-100" />
                    <span className="text-[10px] text-warm-400">&lt;30%</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-4 h-4 rounded bg-yellow-100" />
                    <span className="text-[10px] text-warm-400">&lt;60%</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-4 h-4 rounded bg-green-100" />
                    <span className="text-[10px] text-warm-400">&lt;100%</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-4 h-4 rounded bg-green-200" />
                    <span className="text-[10px] text-warm-400">100%</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Day Details */}
          <div className="w-80 space-y-5">
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <h3 className="text-lg font-display font-semibold text-warm-900 mb-1">
                {selectedDateLabel}
              </h3>
              {selectedDayData && (
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-2 flex-1 bg-cream-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-400 to-green-500 rounded-full transition-all duration-300"
                      style={{ width: `${selectedDayData.rate}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-warm-700">
                    {selectedDayData.rate}%
                  </span>
                </div>
              )}

              {isLoadingHabits ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-gold-500 animate-spin" />
                </div>
              ) : selectedDayHabits.length === 0 ? (
                <div className="text-center py-8 text-warm-400 text-sm">
                  No habits for this day
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedDayHabits.map((habit) => {
                    const icon = categoryIcons[habit.category] || "✨";
                    const isFutureDate = selectedDate > today;

                    return (
                      <div
                        key={habit._id}
                        className={`flex items-center gap-3 p-2.5 rounded-xl transition-all ${
                          habit.completed
                            ? "bg-green-50"
                            : "bg-cream-50"
                        }`}
                      >
                        <span className="text-sm">{icon}</span>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              habit.completed
                                ? "text-green-700 line-through"
                                : "text-warm-800"
                            }`}
                          >
                            {habit.title}
                          </p>
                          <p className="text-[10px] text-warm-400">
                            +{habit.xpReward} XP
                          </p>
                        </div>
                        {!isFutureDate && (
                          <button
                            onClick={() => handleToggleHabit(habit)}
                            disabled={togglingHabit === habit._id}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                              habit.completed
                                ? "bg-green-500 text-white hover:bg-red-400"
                                : "bg-cream-200 text-warm-400 hover:bg-gold-500 hover:text-white"
                            }`}
                          >
                            {togglingHabit === habit._id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Month Stats */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <h3 className="font-display font-semibold text-warm-900 mb-3">
                Month Stats
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-warm-500">Days completed (100%)</span>
                  <span className="font-semibold text-warm-900">
                    {monthData.filter((d) => d.rate === 100).length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-warm-500">Days with activity</span>
                  <span className="font-semibold text-warm-900">
                    {monthData.filter((d) => d.completed > 0).length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-warm-500">Total completions</span>
                  <span className="font-semibold text-warm-900">
                    {monthData.reduce((sum, d) => sum + d.completed, 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-warm-500">Best streak</span>
                  <span className="font-semibold text-gold-600">
                    {streak.longestStreak} days
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

