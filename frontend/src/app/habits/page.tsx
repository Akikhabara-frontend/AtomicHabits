"use client";

import React from "react";
import { Target, Sparkles } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import HabitSelector from "@/components/habits/HabitSelector";
import MyHabitsPanel from "@/components/habits/MyHabitsPanel";
import AIScheduleGenerator from "@/components/habits/AIScheduleGenerator";

export default function HabitsPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-warm-900 mb-1">
              Habit Library
            </h1>
            <p className="text-warm-500">
              Choose habits and set how often you want to do them
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-gold-100 border border-gold-200 rounded-2xl">
            <Sparkles className="w-4 h-4 text-gold-600" />
            <span className="text-gold-700 text-sm font-medium">AI-Powered</span>
          </div>
        </div>

        {/* My Habits - customizable list */}
        <div className="bg-white rounded-3xl shadow-card border border-cream-200 p-5">
          <MyHabitsPanel />
        </div>

        {/* AI Schedule - preferences + Generate button */}
        <AIScheduleGenerator />

        {/* Info banner */}
        <div className="p-4 bg-white border border-cream-200 rounded-2xl shadow-card flex items-start gap-4">
          <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Target className="w-5 h-5 text-gold-600" />
          </div>
          <div>
            <h3 className="font-semibold text-warm-900 mb-1">How it works</h3>
            <p className="text-sm text-warm-500">
              Add habits with <span className="text-gold-600 font-medium">+ Add</span>, then set your preferences (wake/sleep times, free slots, goals) in the AI Schedule section and click <span className="text-gold-600 font-medium">Generate schedule</span> when you&apos;re ready. The AI will create a personalized schedule based on your preferences.
            </p>
          </div>
        </div>

        {/* Habit library selector */}
        <div className="space-y-4">
          <h3 className="text-lg font-display font-semibold text-warm-900">
            Browse & add habits
          </h3>
          <HabitSelector />
        </div>
      </div>
    </DashboardLayout>
  );
}
