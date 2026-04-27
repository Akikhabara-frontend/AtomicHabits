"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Trophy,
  Medal,
  Crown,
  Star,
  Zap,
  Target,
  Award,
  Loader2,
  ChevronUp,
  ChevronDown,
  Flame,
  Users,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuth } from "@/lib/auth-context";
import { leaderboardApi, gamificationApi } from "@/lib/api";

interface LeaderboardUser {
  rank: number;
  userId: string;
  name: string;
  level: number;
  xp: number;
  title: string;
  habitsCount: number;
  totalCompletions: number;
  badgeCount: number;
  isCurrentUser: boolean;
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

type SortMode = "xp" | "completions";

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1)
    return (
      <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full flex items-center justify-center shadow-lg">
        <Crown className="w-5 h-5 text-white" />
      </div>
    );
  if (rank === 2)
    return (
      <div className="w-10 h-10 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center shadow-md">
        <Medal className="w-5 h-5 text-white" />
      </div>
    );
  if (rank === 3)
    return (
      <div className="w-10 h-10 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full flex items-center justify-center shadow-md">
        <Award className="w-5 h-5 text-white" />
      </div>
    );
  return (
    <div className="w-10 h-10 bg-cream-200 rounded-full flex items-center justify-center">
      <span className="text-warm-600 font-bold text-sm">{rank}</span>
    </div>
  );
}

function TopThreeCard({
  user,
  position,
}: {
  user: LeaderboardUser;
  position: 1 | 2 | 3;
}) {
  const bgGradients = {
    1: "from-yellow-400/20 to-amber-500/10 border-yellow-300",
    2: "from-gray-200/40 to-gray-300/20 border-gray-300",
    3: "from-amber-600/10 to-amber-700/5 border-amber-300",
  };

  const avatarGradients = {
    1: "from-yellow-400 to-amber-500",
    2: "from-gray-300 to-gray-400",
    3: "from-amber-600 to-amber-700",
  };

  const sizes = {
    1: "w-20 h-20 text-3xl",
    2: "w-16 h-16 text-2xl",
    3: "w-16 h-16 text-2xl",
  };

  return (
    <div
      className={`bg-gradient-to-b ${bgGradients[position]} rounded-3xl p-5 border flex flex-col items-center text-center ${
        position === 1 ? "order-2 -mt-4" : position === 2 ? "order-1" : "order-3"
      } ${user.isCurrentUser ? "ring-2 ring-gold-400" : ""}`}
    >
      <div className="relative mb-3">
        <div
          className={`${sizes[position]} bg-gradient-to-br ${avatarGradients[position]} rounded-full flex items-center justify-center text-white font-display font-bold shadow-lg`}
        >
          {user.name.charAt(0).toUpperCase()}
        </div>
        {position === 1 && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <Crown className="w-7 h-7 text-yellow-500 drop-shadow-md" />
          </div>
        )}
        <div
          className={`absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-md ${
            position === 1
              ? "bg-yellow-500"
              : position === 2
              ? "bg-gray-400"
              : "bg-amber-600"
          }`}
        >
          {position}
        </div>
      </div>

      <h3 className="font-display font-bold text-warm-900 text-sm mb-0.5 truncate max-w-full">
        {user.name}
        {user.isCurrentUser && (
          <span className="text-gold-500 text-xs ml-1">(You)</span>
        )}
      </h3>
      <p className="text-xs text-warm-400 mb-2">{user.title}</p>

      <div className="flex items-center gap-1 mb-2">
        <Zap className="w-3.5 h-3.5 text-gold-500" />
        <span className="font-bold text-warm-900">
          {user.xp.toLocaleString()}
        </span>
        <span className="text-xs text-warm-400">XP</span>
      </div>

      <div className="flex items-center gap-3 text-xs text-warm-500">
        <span className="flex items-center gap-1">
          <Target className="w-3 h-3" />
          {user.totalCompletions}
        </span>
        <span className="flex items-center gap-1">
          <Star className="w-3 h-3" />
          Lvl {user.level}
        </span>
      </div>
    </div>
  );
}

function LeaderboardRow({ user }: { user: LeaderboardUser }) {
  return (
    <div
      className={`flex items-center gap-4 px-5 py-4 transition-all hover:bg-cream-50 ${
        user.isCurrentUser
          ? "bg-gold-50/70 border-l-4 border-l-gold-400"
          : "border-l-4 border-l-transparent"
      }`}
    >
      <RankBadge rank={user.rank} />

      <div className="w-10 h-10 bg-gradient-to-br from-cream-300 to-cream-400 rounded-full flex items-center justify-center text-warm-700 font-semibold shadow-sm border-2 border-white">
        {user.name.charAt(0).toUpperCase()}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-semibold text-warm-900 text-sm truncate">
            {user.name}
          </h4>
          {user.isCurrentUser && (
            <span className="text-xs text-gold-500 font-medium">(You)</span>
          )}
        </div>
        <p className="text-xs text-warm-400">{user.title}</p>
      </div>

      <div className="flex items-center gap-6">
        <div className="text-center min-w-[60px]">
          <p className="text-sm font-bold text-warm-900">
            {user.xp.toLocaleString()}
          </p>
          <p className="text-[10px] text-warm-400">XP</p>
        </div>

        <div className="text-center min-w-[50px]">
          <p className="text-sm font-bold text-warm-900">
            {user.totalCompletions}
          </p>
          <p className="text-[10px] text-warm-400">Done</p>
        </div>

        <div className="text-center min-w-[40px]">
          <p className="text-sm font-bold text-warm-900">{user.level}</p>
          <p className="text-[10px] text-warm-400">Lvl</p>
        </div>

        <div className="text-center min-w-[40px]">
          <p className="text-sm font-bold text-warm-900">{user.badgeCount}</p>
          <p className="text-[10px] text-warm-400">Badges</p>
        </div>
      </div>
    </div>
  );
}

export default function LeaderboardPage() {
  const { token } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [currentUserRank, setCurrentUserRank] =
    useState<LeaderboardUser | null>(null);
  const [totalUsers, setTotalUsers] = useState(0);
  const [myStats, setMyStats] = useState<GamificationStats | null>(null);
  const [sortBy, setSortBy] = useState<SortMode>("xp");
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const [lbRes, gamRes] = await Promise.all([
        leaderboardApi.getLeaderboard(token, sortBy),
        gamificationApi.getProfile(token),
      ]);
      setLeaderboard(lbRes.leaderboard);
      setCurrentUserRank(lbRes.currentUserRank);
      setTotalUsers(lbRes.totalUsers ?? lbRes.leaderboard.length);
      setMyStats(gamRes.stats);
    } catch (error) {
      console.error("Failed to load leaderboard:", error);
    } finally {
      setIsLoading(false);
    }
  }, [token, sortBy]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const topThree = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  const myRank =
    leaderboard.find((u) => u.isCurrentUser) || currentUserRank;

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
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-warm-900 mb-1">
              Global Leaderboard
            </h1>
            <p className="text-warm-500 flex items-center gap-2">
              <Users className="w-4 h-4" />
              {totalUsers} players competing
            </p>
          </div>

          {/* Sort Toggle */}
          <div className="flex bg-cream-100 rounded-2xl p-1 border border-cream-200">
            <button
              onClick={() => setSortBy("xp")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                sortBy === "xp"
                  ? "bg-white text-gold-600 shadow-card"
                  : "text-warm-500 hover:text-warm-700"
              }`}
            >
              <Zap className="w-3.5 h-3.5 inline mr-1" />
              By XP
            </button>
            <button
              onClick={() => setSortBy("completions")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                sortBy === "completions"
                  ? "bg-white text-gold-600 shadow-card"
                  : "text-warm-500 hover:text-warm-700"
              }`}
            >
              <Target className="w-3.5 h-3.5 inline mr-1" />
              By Completions
            </button>
          </div>
        </div>

        {/* Your Stats Bar */}
        {myStats && myRank && (
          <div className="bg-gradient-to-r from-gold-50 to-cream-50 rounded-3xl p-5 border border-gold-200 shadow-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-gold-400 to-gold-500 rounded-2xl flex items-center justify-center text-white font-display font-bold text-xl shadow-warm">
                  #{myRank.rank}
                </div>
                <div>
                  <h3 className="font-display font-bold text-warm-900">
                    Your Ranking
                  </h3>
                  <p className="text-sm text-warm-500">
                    Out of {totalUsers} players
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-8">
                <div className="text-center">
                  <div className="flex items-center gap-1">
                    <Zap className="w-4 h-4 text-gold-500" />
                    <span className="font-bold text-warm-900 text-lg">
                      {myStats.totalXp.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-warm-400">Total XP</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center gap-1">
                    <Target className="w-4 h-4 text-green-500" />
                    <span className="font-bold text-warm-900 text-lg">
                      {myStats.totalCompletions}
                    </span>
                  </div>
                  <p className="text-xs text-warm-400">Completions</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center gap-1">
                    <Flame className="w-4 h-4 text-orange-500" />
                    <span className="font-bold text-warm-900 text-lg">
                      {myStats.currentStreak}
                    </span>
                  </div>
                  <p className="text-xs text-warm-400">Streak</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center gap-1">
                    <Trophy className="w-4 h-4 text-purple-500" />
                    <span className="font-bold text-warm-900 text-lg">
                      {myStats.badgesEarned}
                    </span>
                  </div>
                  <p className="text-xs text-warm-400">Badges</p>
                </div>
                {myStats.streakMultiplier > 1 && (
                  <div className="text-center px-3 py-1 bg-green-100 rounded-xl border border-green-200">
                    <div className="flex items-center gap-1">
                      <ChevronUp className="w-4 h-4 text-green-600" />
                      <span className="font-bold text-green-700">
                        {myStats.streakMultiplier}x
                      </span>
                    </div>
                    <p className="text-[10px] text-green-600">XP Boost</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Top 3 Podium */}
        {topThree.length >= 3 && (
          <div className="grid grid-cols-3 gap-4 items-end px-8">
            {[topThree[1], topThree[0], topThree[2]].map((user, i) => (
              <TopThreeCard
                key={user.userId}
                user={user}
                position={(i === 0 ? 2 : i === 1 ? 1 : 3) as 1 | 2 | 3}
              />
            ))}
          </div>
        )}

        {/* Rest of Leaderboard */}
        <div className="bg-white rounded-3xl shadow-card border border-cream-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-cream-200 flex items-center justify-between">
            <h2 className="font-display font-semibold text-warm-900">
              All Rankings
            </h2>
            <span className="text-xs text-warm-400">
              {leaderboard.length} users shown
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="text-center py-12">
              <Trophy className="w-12 h-12 text-warm-300 mx-auto mb-3" />
              <p className="text-warm-500">
                No leaderboard data yet. Start completing habits!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-cream-100">
              {leaderboard.map((user) => (
                <LeaderboardRow key={user.userId} user={user} />
              ))}
            </div>
          )}

          {/* Current user if not in list */}
          {currentUserRank && !leaderboard.find((u) => u.isCurrentUser) && (
            <>
              <div className="px-5 py-2 bg-cream-100 text-center">
                <span className="text-xs text-warm-400">• • •</span>
              </div>
              <LeaderboardRow user={currentUserRank} />
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
