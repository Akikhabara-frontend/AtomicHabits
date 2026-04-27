"use client";

import React from "react";
import { Check, Plus, Minus, Clock, MoreHorizontal } from "lucide-react";

interface Habit {
  _id: string;
  title: string;
  description: string;
  difficulty: string;
  xpReward: number;
  category: string;
  scheduledTime?: string;
}

interface HabitCardProps {
  habit: Habit;
  isSelected?: boolean;
  isUserHabit?: boolean;
  isCompleted?: boolean;
  onToggle?: (habitId: string) => void;
  onComplete?: (habit: Habit) => void;
  showCompleteButton?: boolean;
  showTimeSlot?: boolean;
}

const categoryIcons: Record<string, string> = {
  fitness: "🏋️",
  health: "💪",
  learning: "📖",
  mindfulness: "🧘",
  productivity: "⚡",
  general: "✨",
};

export default function HabitCard({
  habit,
  isSelected = false,
  isUserHabit = false,
  isCompleted = false,
  onToggle,
  onComplete,
  showCompleteButton = false,
  showTimeSlot = false,
}: HabitCardProps) {
  const icon = categoryIcons[habit.category] || "✨";

  return (
    <div
      className={`
        bg-white rounded-2xl p-4 border transition-all duration-300
        ${isCompleted ? "border-green-200 bg-green-50/30" : "border-cream-200"}
        ${isSelected || isUserHabit ? "border-gold-400 shadow-warm" : ""}
        ${!isCompleted && !isSelected ? "hover:border-gold-300 hover:shadow-card" : ""}
        shadow-card
      `}
    >
      <div className="flex items-center gap-3">
        {/* Icon */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          isCompleted ? "bg-cream-100" : "bg-gold-100"
        }`}>
          <span className="text-lg">{icon}</span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h4 className={`font-semibold text-sm ${isCompleted ? "text-warm-400 line-through" : "text-warm-900"}`}>
            {habit.title}
          </h4>
          {showTimeSlot && habit.scheduledTime ? (
            <p className="text-xs text-warm-400 flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3" />
              {habit.scheduledTime}
            </p>
          ) : habit.description ? (
            <p className="text-xs text-warm-400 truncate mt-0.5">
              {habit.description}
            </p>
          ) : (
            <p className="text-xs text-gold-500 mt-0.5">+{habit.xpReward} XP</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {showCompleteButton && !isCompleted && (
            <>
              <button className="w-8 h-8 rounded-lg bg-cream-100 text-warm-400 hover:bg-cream-200 flex items-center justify-center transition-colors">
                <MoreHorizontal className="w-4 h-4" />
              </button>
              <button
                onClick={() => onComplete?.(habit)}
                className="w-8 h-8 rounded-lg bg-cream-100 text-warm-400 hover:bg-gold-500 hover:text-white flex items-center justify-center transition-all"
              >
                <Check className="w-4 h-4" />
              </button>
            </>
          )}

          {showCompleteButton && isCompleted && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-green-500 text-white flex items-center justify-center">
                <Check className="w-4 h-4" />
              </div>
              <div className="w-8 h-8 rounded-lg bg-green-500 text-white flex items-center justify-center">
                <Check className="w-4 h-4" />
              </div>
            </div>
          )}

          {onToggle && (
            <button
              onClick={() => onToggle(habit._id)}
              className={`
                flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200
                ${isSelected || isUserHabit
                  ? "bg-gold-500 text-white hover:bg-gold-600"
                  : "bg-cream-100 text-warm-600 hover:bg-gold-100 hover:text-gold-600 hover:border-gold-300"
                }
              `}
              aria-label={isSelected || isUserHabit ? "Remove from schedule" : "Add to schedule"}
            >
              {isSelected || isUserHabit ? (
                <>
                  <Minus className="w-4 h-4" />
                  <span className="hidden sm:inline">Remove</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
