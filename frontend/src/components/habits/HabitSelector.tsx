"use client";

import React, { useState, useEffect } from "react";
import { Search, Filter, Loader2 } from "lucide-react";
import HabitCard from "./HabitCard";
import AddHabitModal, { type Habit } from "./AddHabitModal";
import { habitsApi, userApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface HabitSelectorProps {
  onHabitsChange?: () => void;
}

const categories = ["all", "fitness", "health", "learning", "mindfulness", "productivity", "general"];

export default function HabitSelector({ onHabitsChange }: HabitSelectorProps) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [selectedHabits, setSelectedHabits] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [addModalHabit, setAddModalHabit] = useState<Habit | null>(null);

  const { token, user, refreshUser } = useAuth();

  useEffect(() => {
    const loadHabits = async () => {
      try {
        const response = await habitsApi.getAll();
        setHabits(response.habits);
      } catch (error) {
        console.error("Failed to load habits:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadHabits();
  }, []);

  useEffect(() => {
    if (user?.habits) {
      const userHabitIds = user.habits.map((h) => h._id);
      setSelectedHabits(userHabitIds);
    }
  }, [user]);

  const filteredHabits = habits.filter((habit) => {
    const matchesSearch = habit.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = category === "all" || habit.category === category;
    return matchesSearch && matchesCategory;
  });

  const handleAddHabit = async (
    habitId: string,
    frequencyType: "daily" | "weekly",
    targetCount: number
  ) => {
    if (!token) return;
    setIsSaving(true);
    try {
      await userApi.addHabit(token, habitId, { frequencyType, targetCount });
      setSelectedHabits((prev) => (prev.includes(habitId) ? prev : [...prev, habitId]));
      await refreshUser();
      setAddModalHabit(null);
      onHabitsChange?.();
    } catch (error) {
      console.error("Failed to add habit:", error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveHabit = async (habitId: string) => {
    if (!token) return;
    setIsSaving(true);
    try {
      await userApi.removeHabit(token, habitId);
      setSelectedHabits((prev) => prev.filter((id) => id !== habitId));
      await refreshUser();
      onHabitsChange?.();
    } catch (error) {
      console.error("Failed to remove habit:", error);
      if (selectedHabits.includes(habitId)) {
        setSelectedHabits((prev) => [...prev, habitId]);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleHabit = (habitId: string) => {
    const isSelected = selectedHabits.includes(habitId);
    if (isSelected) {
      handleRemoveHabit(habitId);
    } else {
      const h = filteredHabits.find((x) => x._id === habitId);
      if (h) setAddModalHabit(h);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
      </div>
    );
  }

  return (
    <>
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-400" />
          <input
            type="text"
            placeholder="Search habits..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-cream-300 rounded-2xl text-warm-700 placeholder-warm-400 focus:outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-warm-400" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-4 py-3 bg-white border border-cream-300 rounded-2xl text-warm-700 focus:outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Selected count */}
      <div className="flex items-center justify-between">
        <p className="text-warm-500 text-sm">
          <span className="text-gold-600 font-semibold">{selectedHabits.length}</span> habits in your routine
        </p>
        {isSaving && (
          <div className="flex items-center gap-2 text-warm-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Saving...</span>
          </div>
        )}
      </div>

      {/* Habits grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredHabits.map((habit) => (
          <HabitCard
            key={habit._id}
            habit={habit}
            isSelected={selectedHabits.includes(habit._id)}
            onToggle={handleToggleHabit}
          />
        ))}
      </div>

      {filteredHabits.length === 0 && (
        <div className="text-center py-12 bg-white rounded-3xl border border-cream-200 shadow-card">
          <p className="text-warm-400">No habits found matching your criteria</p>
        </div>
      )}

      {addModalHabit && (
        <AddHabitModal
          habit={addModalHabit}
          onAdd={handleAddHabit}
          onClose={() => setAddModalHabit(null)}
        />
      )}
    </>
  );
}
