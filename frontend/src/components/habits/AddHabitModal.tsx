"use client";

import React, { useState } from "react";
import { X, Repeat, Calendar } from "lucide-react";
export interface Habit {
  _id: string;
  title: string;
  description: string;
  difficulty: string;
  xpReward: number;
  category: string;
}

interface AddHabitModalProps {
  habit: Habit;
  onAdd: (habitId: string, frequencyType: "daily" | "weekly", targetCount: number) => Promise<void>;
  onClose: () => void;
}

const categoryIcons: Record<string, string> = {
  fitness: "🏋️",
  health: "💪",
  learning: "📖",
  mindfulness: "🧘",
  productivity: "⚡",
  general: "✨",
};

export default function AddHabitModal({ habit, onAdd, onClose }: AddHabitModalProps) {
  const [frequencyType, setFrequencyType] = useState<"daily" | "weekly">("daily");
  const [targetCount, setTargetCount] = useState(1);
  const [saving, setSaving] = useState(false);
  const icon = categoryIcons[habit.category] || "✨";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onAdd(habit._id, frequencyType, targetCount);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const dailyOptions = [1, 2, 3, 4, 5, 6, 8, 10];
  const weeklyOptions = [1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-warm-900/40 backdrop-blur-sm animate-fade-in">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-warm-xl border border-cream-200 overflow-hidden animate-slide-up">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-display font-semibold text-warm-900">
              Add habit
            </h3>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-warm-400 hover:bg-cream-100 hover:text-warm-600 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Habit preview */}
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-cream-50 border border-cream-200 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gold-100 flex items-center justify-center text-xl">
              {icon}
            </div>
            <div>
              <p className="font-semibold text-warm-900">{habit.title}</p>
              <p className="text-sm text-warm-500">{habit.description || `+${habit.xpReward} XP`}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Frequency type */}
            <div>
              <label className="block text-sm font-medium text-warm-700 mb-2">
                How often?
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFrequencyType("daily")}
                  className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                    frequencyType === "daily"
                      ? "border-gold-400 bg-gold-50"
                      : "border-cream-200 hover:border-cream-300"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      frequencyType === "daily" ? "bg-gold-200" : "bg-cream-200"
                    }`}
                  >
                    <Repeat className="w-5 h-5 text-gold-600" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-warm-900">Daily</p>
                    <p className="text-xs text-warm-500">Every day</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setFrequencyType("weekly")}
                  className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                    frequencyType === "weekly"
                      ? "border-gold-400 bg-gold-50"
                      : "border-cream-200 hover:border-cream-300"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      frequencyType === "weekly" ? "bg-gold-200" : "bg-cream-200"
                    }`}
                  >
                    <Calendar className="w-5 h-5 text-gold-600" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-warm-900">Weekly</p>
                    <p className="text-xs text-warm-500">Per week</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Target count */}
            <div>
              <label className="block text-sm font-medium text-warm-700 mb-2">
                {frequencyType === "daily"
                  ? "How many times per day?"
                  : "How many times per week?"}
              </label>
              <div className="flex flex-wrap gap-2">
                {(frequencyType === "daily" ? dailyOptions : weeklyOptions).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTargetCount(n)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      targetCount === n
                        ? "bg-gold-500 text-white"
                        : "bg-cream-100 text-warm-600 hover:bg-cream-200"
                    }`}
                  >
                    {n}×
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-2xl border border-cream-300 text-warm-600 font-medium hover:bg-cream-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 rounded-2xl bg-gold-500 text-white font-medium hover:bg-gold-600 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {saving ? "Adding..." : "Add habit"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
