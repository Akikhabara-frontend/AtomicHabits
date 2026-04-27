"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  User,
  Mail,
  Trophy,
  Zap,
  Target,
  Save,
  Loader2,
  Flame,
  TrendingUp,
  Calendar,
  Award,
  Shield,
  Crown,
  Lock,
  Check,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import HabitCard from "@/components/habits/HabitCard";
import { useAuth } from "@/lib/auth-context";
import { userApi, trackingApi, analyticsApi, gamificationApi } from "@/lib/api";

interface Habit {
  _id: string;
  title: string;
  description: string;
  difficulty: string;
  xpReward: number;
  category: string;
}

interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
}

interface OverviewData {
  todayCompleted: number;
  todayTotal: number;
  todayRate: number;
  weekCompleted: number;
  weekRate: number;
  totalXpEarned: number;
  totalCompletions: number;
}

interface BadgeData {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  earned: boolean;
  earnedAt: string | null;
}

interface TitleData {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  priority: number;
}

interface GamificationStats {
  totalXp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  habitsCount: number;
  badgesEarned: number;
  totalBadges: number;
  streakMultiplier: number;
}

type BadgeTab = "all" | "earned" | "locked";

export default function ProfilePage() {
  const { user, token, updateUser, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [streak, setStreak] = useState<StreakData>({
    currentStreak: 0,
    longestStreak: 0,
    totalCompletions: 0,
  });
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [badges, setBadges] = useState<BadgeData[]>([]);
  const [titles, setTitles] = useState<TitleData[]>([]);
  const [gamStats, setGamStats] = useState<GamificationStats | null>(null);
  const [currentTitle, setCurrentTitle] = useState("Newcomer");
  const [badgeTab, setBadgeTab] = useState<BadgeTab>("all");

  const loadStats = useCallback(async () => {
    if (!token) return;
    setIsLoadingStats(true);
    try {
      const [streakRes, overviewRes, gamRes] = await Promise.all([
        trackingApi.getStreak(token),
        analyticsApi.getOverview(token),
        gamificationApi.getProfile(token),
      ]);
      setStreak(streakRes);
      setOverview(overviewRes);
      setBadges(gamRes.badges);
      setTitles(gamRes.titles);
      setGamStats(gamRes.stats);
      setCurrentTitle(gamRes.currentTitle);
    } catch (error) {
      console.error("Failed to load stats:", error);
    } finally {
      setIsLoadingStats(false);
    }
  }, [token]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !name.trim()) return;

    setIsSaving(true);
    setMessage("");

    try {
      const response = await userApi.updateProfile(token, {
        name: name.trim(),
      });
      updateUser({
        ...user!,
        name: response.user.name,
      });
      setMessage("Profile updated successfully!");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Failed to update profile"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveHabit = async (habitId: string) => {
    if (!token) return;

    try {
      await userApi.removeHabit(token, habitId);
      await refreshUser();
    } catch (error) {
      console.error("Failed to remove habit:", error);
    }
  };

  const userHabits = (user?.habits || []) as Habit[];
  const xpToNextLevel = 100 - ((user?.xp || 0) % 100);
  const xpProgress = (user?.xp || 0) % 100;

  const filteredBadges = badges.filter((b) => {
    if (badgeTab === "earned") return b.earned;
    if (badgeTab === "locked") return !b.earned;
    return true;
  });

  const badgeCategoryGroups = filteredBadges.reduce(
    (groups, badge) => {
      const cat = badge.category;
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(badge);
      return groups;
    },
    {} as Record<string, BadgeData[]>
  );

  const categoryLabels: Record<string, { label: string; icon: React.ReactNode }> = {
    completion: { label: "Completions", icon: <Target className="w-4 h-4" /> },
    streak: { label: "Streaks", icon: <Flame className="w-4 h-4" /> },
    xp: { label: "Experience", icon: <Zap className="w-4 h-4" /> },
    collection: { label: "Collection", icon: <Calendar className="w-4 h-4" /> },
    special: { label: "Special", icon: <Crown className="w-4 h-4" /> },
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-display font-bold text-warm-900 mb-1">
            Your Profile
          </h1>
          <p className="text-warm-500">
            Manage your account, view badges, and track your progress
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column - Profile info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile card */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-cream-200">
              <div className="flex items-center gap-5 mb-6">
                <div className="w-20 h-20 bg-gradient-to-br from-gold-400 to-gold-500 rounded-2xl flex items-center justify-center text-white font-display font-bold text-3xl shadow-warm">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-display font-bold text-warm-900">
                    {user?.name}
                  </h2>
                  <p className="text-warm-500 flex items-center gap-2 mt-1">
                    <Mail className="w-4 h-4" />
                    {user?.email}
                  </p>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span className="px-3 py-1 bg-gold-100 text-gold-700 text-sm rounded-full font-medium border border-gold-200">
                      Level {user?.level}
                    </span>
                    <span className="px-3 py-1 bg-purple-50 text-purple-600 text-sm rounded-full font-medium border border-purple-200 flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      {currentTitle}
                    </span>
                    <span className="text-warm-400 text-sm">
                      {user?.xp} XP total
                    </span>
                    {streak.currentStreak > 0 && (
                      <span className="px-3 py-1 bg-orange-50 text-orange-600 text-sm rounded-full font-medium border border-orange-200 flex items-center gap-1">
                        <Flame className="w-3 h-3" />
                        {streak.currentStreak} day streak
                      </span>
                    )}
                    {gamStats && gamStats.streakMultiplier > 1 && (
                      <span className="px-3 py-1 bg-green-50 text-green-600 text-sm rounded-full font-medium border border-green-200 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {gamStats.streakMultiplier}x XP
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                {message && (
                  <div
                    className={`p-3 rounded-xl text-sm ${
                      message.includes("success")
                        ? "bg-green-50 text-green-600 border border-green-200"
                        : "bg-red-50 text-red-600 border border-red-200"
                    }`}
                  >
                    {message}
                  </div>
                )}

                <Input
                  label="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  icon={<User className="w-5 h-5" />}
                  placeholder="Enter your name"
                />

                <Input
                  label="Email"
                  value={user?.email || ""}
                  disabled
                  icon={<Mail className="w-5 h-5" />}
                  className="opacity-60"
                />

                <Button type="submit" variant="gold" isLoading={isSaving}>
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </form>
            </div>

            {/* Badges Section */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-cream-200">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Award className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-display font-semibold text-warm-900">
                      Badges & Achievements
                    </h3>
                    <p className="text-sm text-warm-400">
                      {gamStats?.badgesEarned || 0} / {gamStats?.totalBadges || 0} earned
                    </p>
                  </div>
                </div>

                {/* Badge progress */}
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-cream-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-400 to-purple-500 rounded-full transition-all duration-500"
                      style={{
                        width: `${
                          gamStats
                            ? (gamStats.badgesEarned / gamStats.totalBadges) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-xs text-warm-400">
                    {gamStats
                      ? Math.round(
                          (gamStats.badgesEarned / gamStats.totalBadges) * 100
                        )
                      : 0}
                    %
                  </span>
                </div>
              </div>

              {/* Tab filters */}
              <div className="flex gap-2 mb-5">
                {(["all", "earned", "locked"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setBadgeTab(tab)}
                    className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-all ${
                      badgeTab === tab
                        ? "bg-warm-900 text-white"
                        : "bg-cream-100 text-warm-500 hover:bg-cream-200"
                    }`}
                  >
                    {tab === "all"
                      ? "All"
                      : tab === "earned"
                      ? `Earned (${badges.filter((b) => b.earned).length})`
                      : `Locked (${badges.filter((b) => !b.earned).length})`}
                  </button>
                ))}
              </div>

              {/* Badge grid by category */}
              {isLoadingStats ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="w-6 h-6 text-warm-400 animate-spin" />
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.entries(badgeCategoryGroups).map(
                    ([category, catBadges]) => (
                      <div key={category}>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-warm-500">
                            {categoryLabels[category]?.icon}
                          </span>
                          <h4 className="text-sm font-semibold text-warm-700">
                            {categoryLabels[category]?.label || category}
                          </h4>
                          <span className="text-xs text-warm-400">
                            ({catBadges.filter((b) => b.earned).length}/
                            {catBadges.length})
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                          {catBadges.map((badge) => (
                            <div
                              key={badge.id}
                              className={`relative rounded-2xl p-4 text-center transition-all ${
                                badge.earned
                                  ? "bg-gradient-to-b from-gold-50 to-cream-50 border border-gold-200 shadow-card"
                                  : "bg-cream-50 border border-cream-200 opacity-60"
                              }`}
                            >
                              <div
                                className={`text-3xl mb-2 ${
                                  badge.earned ? "" : "grayscale"
                                }`}
                              >
                                {badge.icon}
                              </div>
                              <h5
                                className={`text-xs font-semibold mb-1 ${
                                  badge.earned
                                    ? "text-warm-900"
                                    : "text-warm-500"
                                }`}
                              >
                                {badge.name}
                              </h5>
                              <p className="text-[10px] text-warm-400 leading-tight">
                                {badge.description}
                              </p>
                              {badge.earned && (
                                <div className="absolute top-2 right-2">
                                  <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                                    <Check className="w-3 h-3 text-white" />
                                  </div>
                                </div>
                              )}
                              {!badge.earned && (
                                <div className="absolute top-2 right-2">
                                  <Lock className="w-3.5 h-3.5 text-warm-300" />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  )}

                  {filteredBadges.length === 0 && (
                    <div className="text-center py-8">
                      <Award className="w-10 h-10 text-warm-300 mx-auto mb-2" />
                      <p className="text-warm-400 text-sm">
                        {badgeTab === "earned"
                          ? "No badges earned yet. Keep completing habits!"
                          : "No locked badges - you've earned them all!"}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Titles Section */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-cream-200">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center">
                  <Crown className="w-5 h-5 text-gold-600" />
                </div>
                <div>
                  <h3 className="text-lg font-display font-semibold text-warm-900">
                    Titles
                  </h3>
                  <p className="text-sm text-warm-400">
                    Current:{" "}
                    <span className="font-semibold text-purple-600">
                      {currentTitle}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {titles.map((title) => (
                  <div
                    key={title.id}
                    className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${
                      currentTitle === title.name
                        ? "bg-gradient-to-r from-purple-50 to-gold-50 border border-purple-200 shadow-card"
                        : title.unlocked
                        ? "bg-green-50/50 border border-green-200"
                        : "bg-cream-50 border border-cream-200 opacity-60"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        currentTitle === title.name
                          ? "bg-purple-500 text-white"
                          : title.unlocked
                          ? "bg-green-100 text-green-600"
                          : "bg-cream-200 text-warm-400"
                      }`}
                    >
                      {currentTitle === title.name ? (
                        <Crown className="w-5 h-5" />
                      ) : title.unlocked ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        <Lock className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4
                          className={`font-semibold text-sm ${
                            title.unlocked ? "text-warm-900" : "text-warm-500"
                          }`}
                        >
                          {title.name}
                        </h4>
                        {currentTitle === title.name && (
                          <span className="text-[10px] px-2 py-0.5 bg-purple-500 text-white rounded-full">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-warm-400">
                        {title.description}
                      </p>
                    </div>
                    {title.unlocked && (
                      <Check className="w-5 h-5 text-green-500" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* User's habits */}
            <div className="bg-white rounded-3xl p-6 shadow-card border border-cream-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-semibold text-warm-900">
                  Your Habits
                </h3>
                <span className="text-sm text-warm-400">
                  {userHabits.length} active
                </span>
              </div>

              {userHabits.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-14 h-14 bg-cream-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Target className="w-7 h-7 text-warm-400" />
                  </div>
                  <p className="text-warm-500 mb-3">
                    You haven&apos;t added any habits yet.
                  </p>
                  <a
                    href="/habits"
                    className="text-gold-600 hover:text-gold-700 font-medium transition-colors"
                  >
                    Browse habits →
                  </a>
                </div>
              ) : (
                <div className="space-y-3">
                  {userHabits.map((habit) => (
                    <HabitCard
                      key={habit._id}
                      habit={habit}
                      isUserHabit
                      onToggle={handleRemoveHabit}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column - Stats */}
          <div className="space-y-5">
            {/* Level progress */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-gold-600" />
                </div>
                <div>
                  <p className="text-sm text-warm-400">Current Level</p>
                  <p className="text-2xl font-display font-bold text-warm-900">
                    {user?.level || 1}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-warm-400">
                  <span>Level {user?.level}</span>
                  <span>Level {(user?.level || 1) + 1}</span>
                </div>
                <div className="h-2.5 bg-cream-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-gold-400 to-gold-500 rounded-full transition-all duration-500"
                    style={{ width: `${xpProgress}%` }}
                  />
                </div>
                <p className="text-center text-xs text-warm-400">
                  {xpToNextLevel} XP to next level
                </p>
              </div>
            </div>

            {/* XP Multiplier */}
            {gamStats && gamStats.streakMultiplier > 1 && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-3xl p-5 shadow-card border border-green-200">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-green-700 font-medium">
                      Streak Bonus Active
                    </p>
                    <p className="text-2xl font-display font-bold text-green-800">
                      {gamStats.streakMultiplier}x XP
                    </p>
                  </div>
                </div>
                <p className="text-xs text-green-600">
                  Your {gamStats.currentStreak}-day streak is boosting every
                  habit completion!
                </p>
              </div>
            )}

            {/* Total XP */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center">
                  <Zap className="w-5 h-5 text-gold-600" />
                </div>
                <div>
                  <p className="text-sm text-warm-400">Total XP</p>
                  <p className="text-2xl font-display font-bold text-warm-900">
                    {user?.xp || 0}
                  </p>
                </div>
              </div>
            </div>

            {/* Streak */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                  <Flame className="w-5 h-5 text-orange-500" />
                </div>
                <div>
                  <p className="text-sm text-warm-400">Streaks</p>
                  {isLoadingStats ? (
                    <Loader2 className="w-4 h-4 animate-spin text-warm-400" />
                  ) : (
                    <p className="text-2xl font-display font-bold text-warm-900">
                      {streak.currentStreak} days
                    </p>
                  )}
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-warm-400">Best streak</span>
                  <span className="font-semibold text-warm-700">
                    {streak.longestStreak} days
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-warm-400">Total completions</span>
                  <span className="font-semibold text-warm-700">
                    {streak.totalCompletions}
                  </span>
                </div>
              </div>
            </div>

            {/* Weekly stats */}
            {overview && (
              <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-warm-400">This Week</p>
                    <p className="text-2xl font-display font-bold text-warm-900">
                      {overview.weekRate}%
                    </p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-warm-400">Completed</span>
                    <span className="font-semibold text-warm-700">
                      {overview.weekCompleted}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-warm-400">Today</span>
                    <span className="font-semibold text-warm-700">
                      {overview.todayCompleted}/{overview.todayTotal}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Badges summary */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                  <Award className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-warm-400">Badges</p>
                  <p className="text-2xl font-display font-bold text-warm-900">
                    {gamStats?.badgesEarned || 0}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {badges
                  .filter((b) => b.earned)
                  .slice(0, 8)
                  .map((b) => (
                    <span
                      key={b.id}
                      title={b.name}
                      className="text-lg cursor-default"
                    >
                      {b.icon}
                    </span>
                  ))}
                {(gamStats?.badgesEarned || 0) > 8 && (
                  <span className="text-xs text-warm-400 self-center">
                    +{(gamStats?.badgesEarned || 0) - 8} more
                  </span>
                )}
              </div>
            </div>

            {/* Active Habits */}
            <div className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-gold-600" />
                </div>
                <div>
                  <p className="text-sm text-warm-400">Active Habits</p>
                  <p className="text-2xl font-display font-bold text-warm-900">
                    {userHabits.length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
