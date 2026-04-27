import mongoose from "mongoose";
import Badge from "../models/Badge.js";
import User from "../models/User.js";
import HabitLog from "../models/HabitLog.js";
import {
  BADGE_DEFINITIONS,
  TITLE_DEFINITIONS,
  STREAK_BONUSES,
  STREAK_MULTIPLIERS,
  type BadgeDefinition,
} from "../data/badges.js";

interface UserStats {
  xp: number;
  level: number;
  habitsCount: number;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  accountAgeDays: number;
  earnedBadgeIds: Set<string>;
}

async function getUserStats(userId: string | mongoose.Types.ObjectId): Promise<UserStats> {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  const totalCompletions = await HabitLog.countDocuments({
    userId: user._id,
    completed: true,
  });

  const streak = await calculateStreak(userId.toString());
  const earnedBadges = await Badge.find({ userId: user._id }).select("badgeId");
  const earnedBadgeIds = new Set(earnedBadges.map((b) => b.badgeId));

  const accountAgeDays = Math.floor(
    (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    xp: user.xp,
    level: user.level,
    habitsCount: user.habits.length,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    totalCompletions,
    accountAgeDays,
    earnedBadgeIds,
  };
}

async function calculateStreak(userId: string): Promise<{ currentStreak: number; longestStreak: number }> {
  const user = await User.findById(userId);
  if (!user || user.habits.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const totalHabits = user.habits.length;
  const threshold = Math.ceil(totalHabits * 0.5);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 364);

  const startStr = startDate.toISOString().split("T")[0];
  const endStr = today.toISOString().split("T")[0];

  const completedByDate = await HabitLog.aggregate<{ _id: string; count: number }>([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        date: { $gte: startStr, $lte: endStr },
        completed: true,
      },
    },
    { $group: { _id: "$date", count: { $sum: 1 } } },
  ]);

  const dateMap = new Map(completedByDate.map((d) => [d._id, d.count]));

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  const checkDate = new Date(today);

  for (let i = 0; i < 365; i++) {
    const dateStr = checkDate.toISOString().split("T")[0];
    const completedCount = dateMap.get(dateStr) ?? 0;
    const dayCompleted = completedCount >= threshold;

    if (i === 0 && !dayCompleted) {
      checkDate.setDate(checkDate.getDate() - 1);
      continue;
    }

    if (dayCompleted) {
      if (i <= 1 || currentStreak > 0) currentStreak++;
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      if (currentStreak > 0) break;
      tempStreak = 0;
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return { currentStreak, longestStreak };
}

function checkBadgeEligibility(badge: BadgeDefinition, stats: UserStats): boolean {
  const { type, value } = badge.requirement;

  switch (type) {
    case "streak":
      return stats.currentStreak >= value || stats.longestStreak >= value;
    case "totalCompletions":
      return stats.totalCompletions >= value;
    case "xp":
      return stats.xp >= value;
    case "habitsCount":
      return stats.habitsCount >= value;
    case "level":
      return stats.level >= value;
    case "accountAge":
      return stats.accountAgeDays >= value;
    default:
      return false;
  }
}

export async function checkAndAwardBadges(
  userId: string | mongoose.Types.ObjectId
): Promise<{ newBadges: Array<{ badgeId: string; name: string; icon: string; description: string }> }> {
  const stats = await getUserStats(userId);
  const newBadges: Array<{ badgeId: string; name: string; icon: string; description: string }> = [];

  for (const badge of BADGE_DEFINITIONS) {
    if (stats.earnedBadgeIds.has(badge.id)) continue;

    if (checkBadgeEligibility(badge, stats)) {
      try {
        await Badge.create({
          userId,
          badgeId: badge.id,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          category: badge.category,
        });
        newBadges.push({
          badgeId: badge.id,
          name: badge.name,
          icon: badge.icon,
          description: badge.description,
        });
      } catch (err: unknown) {
        if (err && typeof err === "object" && "code" in err && (err as { code: number }).code === 11000) {
          continue;
        }
        throw err;
      }
    }
  }

  // Update user title based on new stats
  await updateUserTitle(userId, stats);

  return { newBadges };
}

export async function updateUserTitle(
  userId: string | mongoose.Types.ObjectId,
  stats?: UserStats
): Promise<string> {
  const s = stats || (await getUserStats(userId));
  const badgeCount = s.earnedBadgeIds.size;

  let bestTitle = TITLE_DEFINITIONS[0];

  for (const title of TITLE_DEFINITIONS) {
    const req = title.requirements;
    const meets =
      (req.minXp === undefined || s.xp >= req.minXp) &&
      (req.minStreak === undefined || s.currentStreak >= req.minStreak || s.longestStreak >= req.minStreak) &&
      (req.minCompletions === undefined || s.totalCompletions >= req.minCompletions) &&
      (req.minHabits === undefined || s.habitsCount >= req.minHabits) &&
      (req.minLevel === undefined || s.level >= req.minLevel) &&
      (req.minBadges === undefined || badgeCount >= req.minBadges);

    if (meets && title.priority > bestTitle.priority) {
      bestTitle = title;
    }
  }

  await User.findByIdAndUpdate(userId, { title: bestTitle.name });

  return bestTitle.name;
}

export function getStreakMultiplier(currentStreak: number): number {
  for (const sm of STREAK_MULTIPLIERS) {
    if (currentStreak >= sm.minDays) {
      return sm.multiplier;
    }
  }
  return 1.0;
}

export async function checkStreakBonus(
  userId: string | mongoose.Types.ObjectId
): Promise<{ bonusXp: number; milestones: string[] }> {
  const streak = await calculateStreak(userId.toString());
  const earnedBadges = await Badge.find({ userId }).select("badgeId");
  const earnedIds = new Set(earnedBadges.map((b) => b.badgeId));

  let bonusXp = 0;
  const milestones: string[] = [];

  for (const sb of STREAK_BONUSES) {
    const bonusBadgeId = `streak_bonus_${sb.days}`;
    if (streak.currentStreak >= sb.days && !earnedIds.has(bonusBadgeId)) {
      bonusXp += sb.bonus;
      milestones.push(sb.label);

      try {
        await Badge.create({
          userId,
          badgeId: bonusBadgeId,
          name: `${sb.label}`,
          description: `Earned ${sb.bonus} bonus XP for ${sb.days}-day streak`,
          icon: "🎁",
          category: "streak",
        });
      } catch {
        // Duplicate - ignore
      }
    }
  }

  return { bonusXp, milestones };
}

export async function getGamificationProfile(userId: string | mongoose.Types.ObjectId) {
  const stats = await getUserStats(userId);
  const badges = await Badge.find({ userId })
    .select("badgeId name description icon category earnedAt")
    .sort({ earnedAt: -1 });

  const user = await User.findById(userId).select("title");
  const streakMultiplier = getStreakMultiplier(stats.currentStreak);

  const allBadges = BADGE_DEFINITIONS.map((def) => {
    const earned = badges.find((b) => b.badgeId === def.id);
    return {
      ...def,
      earned: !!earned,
      earnedAt: earned?.earnedAt || null,
    };
  });

  const allTitles = TITLE_DEFINITIONS.map((def) => {
    const req = def.requirements;
    const meets =
      (req.minXp === undefined || stats.xp >= req.minXp) &&
      (req.minStreak === undefined || stats.currentStreak >= req.minStreak || stats.longestStreak >= req.minStreak) &&
      (req.minCompletions === undefined || stats.totalCompletions >= req.minCompletions) &&
      (req.minHabits === undefined || stats.habitsCount >= req.minHabits) &&
      (req.minLevel === undefined || stats.level >= req.minLevel) &&
      (req.minBadges === undefined || stats.earnedBadgeIds.size >= req.minBadges);
    return {
      ...def,
      unlocked: meets,
    };
  });

  return {
    currentTitle: (user as { title?: string })?.title || "Newcomer",
    badges: allBadges,
    titles: allTitles,
    stats: {
      totalXp: stats.xp,
      level: stats.level,
      currentStreak: stats.currentStreak,
      longestStreak: stats.longestStreak,
      totalCompletions: stats.totalCompletions,
      habitsCount: stats.habitsCount,
      badgesEarned: badges.length,
      totalBadges: BADGE_DEFINITIONS.length,
      streakMultiplier,
    },
  };
}
