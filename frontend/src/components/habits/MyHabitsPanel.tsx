"use client";

import React, { useState } from "react";
import { Target, Repeat, Calendar, Loader2, Settings2, Trash2, Check } from "lucide-react";
import { userApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export interface UserHabit {
  _id: string;
  title: string;
  description?: string;
  difficulty: string;
  xpReward: number;
  category: string;
  frequencyType?: "daily" | "weekly";
  targetCount?: number;
}

interface MyHabitsPanelProps {
  onHabitsChange?: () => void;
}

const categoryIcons: Record<string, string> = {
  fitness: "🏋️",
  health: "💪",
  learning: "📖",
  mindfulness: "🧘",
  productivity: "⚡",
  general: "✨",
};

export default function MyHabitsPanel({ onHabitsChange }: MyHabitsPanelProps) {
  const { token, user, refreshUser } = useAuth();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFreq, setEditFreq] = useState<{ type: "daily" | "weekly"; count: number } | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const habits = (user?.habits ?? []) as UserHabit[];

  const handleUpdatePreferences = async (habitId: string) => {
    if (!token || !editFreq) return;
    try {
      await userApi.updateHabitPreferences(token, habitId, {
        frequencyType: editFreq.type,
        targetCount: editFreq.count,
      });
      await refreshUser();
      setEditingId(null);
      setEditFreq(null);
      onHabitsChange?.();
    } catch (e) {
      console.error("Failed to update preferences:", e);
    }
  };

  const handleRemove = async (habitId: string) => {
    if (!token) return;
    setRemovingId(habitId);
    try {
      await userApi.removeHabit(token, habitId);
      await refreshUser();
      onHabitsChange?.();
    } catch (e) {
      console.error("Failed to remove habit:", e);
    } finally {
      setRemovingId(null);
    }
  };

  const startEdit = (h: UserHabit) => {
    setEditingId(h._id);
    setEditFreq({
      type: (h.frequencyType as "daily" | "weekly") || "daily",
      count: h.targetCount ?? 1,
    });
  };

  if (habits.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-cream-200 shadow-card p-8 text-center">
        <div className="w-16 h-16 bg-cream-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Target className="w-8 h-8 text-warm-400" />
        </div>
        <h3 className="font-display font-semibold text-warm-900 mb-2">
          No habits yet
        </h3>
        <p className="text-warm-500 text-sm max-w-sm mx-auto">
          Browse the habit library below and add habits with your preferred frequency. You can choose daily or weekly and set how many times you want to complete each.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-warm-700 flex items-center gap-2">
        <Target className="w-4 h-4 text-gold-500" />
        My habits ({habits.length})
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {habits.map((h) => {
          const icon = categoryIcons[h.category] || "✨";
          const isEditing = editingId === h._id;
          const isRemoving = removingId === h._id;
          const ft = (editFreq?.type ?? h.frequencyType) || "daily";
          const tc = editFreq?.count ?? h.targetCount ?? 1;

          return (
            <div
              key={h._id}
              className="bg-white rounded-2xl border border-cream-200 shadow-card p-4 flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-xl bg-gold-100 flex items-center justify-center text-lg flex-shrink-0">
                {icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-warm-900 text-sm truncate">
                  {h.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        value={ft}
                        onChange={(e) =>
                          setEditFreq((p) =>
                            p ? { ...p, type: e.target.value as "daily" | "weekly" } : null
                          )
                        }
                        className="text-xs px-2 py-1 rounded-lg border border-cream-300 bg-white"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                      </select>
                      <select
                        value={tc}
                        onChange={(e) =>
                          setEditFreq((p) =>
                            p ? { ...p, count: Number(e.target.value) } : null
                          )
                        }
                        className="text-xs px-2 py-1 rounded-lg border border-cream-300 bg-white w-14"
                      >
                        {Array.from({ length: ft === "daily" ? 10 : 7 }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}×
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-warm-500 bg-cream-100 px-2 py-0.5 rounded-lg">
                      {(h.frequencyType || "daily") === "daily" ? (
                        <Repeat className="w-3 h-3" />
                      ) : (
                        <Calendar className="w-3 h-3" />
                      )}
                      {h.targetCount ?? 1}× {h.frequencyType === "weekly" ? "/ week" : "/ day"}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                {isEditing ? (
                  <>
                    <button
                      onClick={() => handleUpdatePreferences(h._id)}
                      className="p-2 rounded-lg bg-gold-500 text-white hover:bg-gold-600"
                      aria-label="Save"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setEditFreq(null);
                      }}
                      className="text-xs text-warm-500 hover:text-warm-700 px-2"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => startEdit(h)}
                      className="p-2 rounded-lg text-warm-400 hover:bg-cream-100 hover:text-gold-600 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Edit frequency"
                    >
                      <Settings2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRemove(h._id)}
                      disabled={isRemoving}
                      className="p-2 rounded-lg text-warm-400 hover:bg-red-50 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                      aria-label="Remove"
                    >
                      {isRemoving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
