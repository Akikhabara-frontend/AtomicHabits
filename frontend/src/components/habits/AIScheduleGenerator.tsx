"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Sparkles, Clock, Loader2, ChevronDown, ChevronUp, Lightbulb } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { aiApi, preferencesApi } from "@/lib/api";

const GOAL_OPTIONS = ["general", "fitness", "health", "learning", "mindfulness", "productivity"];

const categoryIcons: Record<string, string> = {
  fitness: "🏋️",
  health: "💪",
  learning: "📖",
  mindfulness: "🧘",
  productivity: "⚡",
  general: "✨",
};

interface ScheduleItem {
  habitId: string;
  title: string;
  category: string;
  difficulty: string;
  durationMinutes: number;
  scheduledTime: string;
  timeSlotLabel?: string;
  tip?: string;
}

interface SchedulePrefs {
  wakeTime: string;
  sleepTime: string;
  freeTimeSlots: { start: string; end: string; label?: string }[];
  goals: string[];
  preferredHabitDuration: number;
}

const defaultPrefs: SchedulePrefs = {
  wakeTime: "07:00",
  sleepTime: "23:00",
  freeTimeSlots: [
    { start: "07:00", end: "08:00", label: "Morning" },
    { start: "12:00", end: "13:00", label: "Lunch break" },
    { start: "18:00", end: "22:00", label: "Evening" },
  ],
  goals: ["general"],
  preferredHabitDuration: 15,
};

export default function AIScheduleGenerator() {
  const { token } = useAuth();
  const [prefs, setPrefs] = useState<SchedulePrefs | null>(null);
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [scheduleMessage, setScheduleMessage] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const loadPrefs = useCallback(async () => {
    if (!token) return;
    setPrefsLoading(true);
    try {
      const data = await preferencesApi.getSchedule(token);
      setPrefs({
        wakeTime: data.wakeTime ?? defaultPrefs.wakeTime,
        sleepTime: data.sleepTime ?? defaultPrefs.sleepTime,
        freeTimeSlots: data.freeTimeSlots ?? defaultPrefs.freeTimeSlots,
        goals: data.goals ?? defaultPrefs.goals,
        preferredHabitDuration: data.preferredHabitDuration ?? defaultPrefs.preferredHabitDuration,
      });
    } catch {
      setPrefs(defaultPrefs);
    } finally {
      setPrefsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPrefs();
  }, [loadPrefs]);

  const updatePrefs = (updater: (p: SchedulePrefs) => SchedulePrefs) => {
    setPrefs((p) => (p ? updater(p) : p));
  };

  const addTimeSlot = () => {
    updatePrefs((p) => ({
      ...p,
      freeTimeSlots: [...p.freeTimeSlots, { start: "09:00", end: "10:00", label: "New slot" }],
    }));
  };

  const updateTimeSlot = (idx: number, field: string, value: string | number) => {
    updatePrefs((p) => {
      const slots = [...p.freeTimeSlots];
      slots[idx] = { ...slots[idx], [field]: value };
      return { ...p, freeTimeSlots: slots };
    });
  };

  const removeTimeSlot = (idx: number) => {
    updatePrefs((p) =>
      p.freeTimeSlots.length > 1
        ? { ...p, freeTimeSlots: p.freeTimeSlots.filter((_, i) => i !== idx) }
        : p
    );
  };

  const toggleGoal = (goal: string) => {
    updatePrefs((p) => {
      const has = p.goals.includes(goal);
      return {
        ...p,
        goals: has ? p.goals.filter((g) => g !== goal) : [...p.goals, goal],
      };
    });
  };

  const handleGenerate = async () => {
    if (!token || !prefs) return;
    setGenerating(true);
    setScheduleMessage(null);
    try {
      await preferencesApi.updateSchedule(token, prefs);
      const res = await aiApi.getSchedule(token);
      setSchedule(res.schedule || []);
      setScheduleMessage(res.message || null);
      setHasGenerated(true);
    } catch {
      setSchedule([]);
      setScheduleMessage("Failed to generate schedule. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  if (prefsLoading || !prefs) {
    return (
      <div className="bg-white rounded-3xl shadow-card border border-cream-200 p-8 flex justify-center">
        <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-card border border-cream-200 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-cream-50/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-gold-600" />
          </div>
          <div>
            <h3 className="font-semibold text-warm-900">AI Personalized Schedule</h3>
            <p className="text-sm text-warm-500">
              Set preferences and generate a schedule for your habits
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-warm-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-warm-400" />
        )}
      </button>

      {expanded && (
        <div className="px-5 pb-5 border-t border-cream-100 space-y-5">
          {/* Preferences form */}
          <div className="space-y-4 pt-4">
            <h4 className="text-sm font-semibold text-warm-800">Your preferences</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-warm-600 mb-1">Wake time</label>
                <input
                  type="time"
                  value={prefs.wakeTime}
                  onChange={(e) => updatePrefs((p) => ({ ...p, wakeTime: e.target.value }))}
                  className="w-full px-3 py-2 bg-cream-50 border border-cream-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-warm-600 mb-1">Sleep time</label>
                <input
                  type="time"
                  value={prefs.sleepTime}
                  onChange={(e) => updatePrefs((p) => ({ ...p, sleepTime: e.target.value }))}
                  className="w-full px-3 py-2 bg-cream-50 border border-cream-200 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-warm-600 mb-2">
                Free time slots (when you can do habits)
              </label>
              <div className="space-y-2">
                {prefs.freeTimeSlots.map((slot, idx) => (
                  <div key={idx} className="flex items-center gap-2 flex-wrap">
                    <input
                      type="time"
                      value={slot.start}
                      onChange={(e) => updateTimeSlot(idx, "start", e.target.value)}
                      className="px-3 py-2 bg-cream-50 border border-cream-200 rounded-lg text-sm w-24"
                    />
                    <span className="text-warm-400">–</span>
                    <input
                      type="time"
                      value={slot.end}
                      onChange={(e) => updateTimeSlot(idx, "end", e.target.value)}
                      className="px-3 py-2 bg-cream-50 border border-cream-200 rounded-lg text-sm w-24"
                    />
                    <input
                      type="text"
                      value={slot.label || ""}
                      onChange={(e) => updateTimeSlot(idx, "label", e.target.value)}
                      placeholder="Label"
                      className="flex-1 min-w-[80px] px-3 py-2 bg-cream-50 border border-cream-200 rounded-lg text-sm"
                    />
                    {prefs.freeTimeSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTimeSlot(idx)}
                        className="text-red-500 hover:text-red-600 text-xs"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addTimeSlot}
                  className="text-gold-600 hover:text-gold-700 text-sm font-medium"
                >
                  + Add time slot
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-warm-600 mb-2">Goals</label>
              <div className="flex flex-wrap gap-2">
                {GOAL_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGoal(g)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      prefs.goals.includes(g)
                        ? "bg-gold-500 text-white"
                        : "bg-cream-100 text-warm-600 hover:bg-cream-200"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-warm-600 mb-1">
                Duration per habit (min)
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={prefs.preferredHabitDuration}
                onChange={(e) =>
                  updatePrefs((p) => ({
                    ...p,
                    preferredHabitDuration: parseInt(e.target.value, 10) || 15,
                  }))
                }
                className="w-20 px-3 py-2 bg-cream-50 border border-cream-200 rounded-xl text-sm"
              />
            </div>
          </div>

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="w-full py-3 px-4 rounded-2xl bg-gold-500 text-white font-semibold hover:bg-gold-600 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate schedule
              </>
            )}
          </button>

          {/* Results */}
          {hasGenerated && (
            <div className="space-y-3 pt-2 border-t border-cream-100">
              <h4 className="text-sm font-semibold text-warm-800">Generated schedule</h4>
              {generating ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
                </div>
              ) : schedule.length > 0 ? (
                <div className="space-y-3">
                  {schedule.map((item, idx) => (
                    <div
                      key={`${item.habitId}-${item.scheduledTime}-${idx}`}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-cream-50 hover:bg-cream-100 transition-colors"
                    >
                      <span className="text-lg">{categoryIcons[item.category] || "✨"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-warm-900 text-sm">{item.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-gold-600 font-medium">
                            {item.scheduledTime}
                          </span>
                          {item.timeSlotLabel && (
                            <span className="text-xs text-warm-400">· {item.timeSlotLabel}</span>
                          )}
                          <span className="text-xs text-warm-400">
                            · {item.durationMinutes} min
                          </span>
                        </div>
                        {item.tip && (
                          <p className="text-xs text-warm-500 mt-1 flex items-start gap-1">
                            <Lightbulb className="w-3 h-3 flex-shrink-0 mt-0.5" />
                            {item.tip}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cream-200 text-warm-600 capitalize">
                        {item.difficulty}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-warm-500 py-4 text-center">
                  {scheduleMessage || "Add habits to your routine above, then generate a schedule."}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
