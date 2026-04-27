export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: "streak" | "completion" | "xp" | "collection" | "special";
  requirement: {
    type: "streak" | "totalCompletions" | "xp" | "habitsCount" | "level" | "accountAge" | "perfectDay" | "perfectWeek";
    value: number;
  };
}

export interface TitleDefinition {
  id: string;
  name: string;
  description: string;
  requirements: {
    minXp?: number;
    minStreak?: number;
    minCompletions?: number;
    minHabits?: number;
    minLevel?: number;
    minBadges?: number;
  };
  priority: number;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  // Completion badges
  {
    id: "first_step",
    name: "First Step",
    description: "Complete your very first habit",
    icon: "👣",
    category: "completion",
    requirement: { type: "totalCompletions", value: 1 },
  },
  {
    id: "ten_down",
    name: "Ten Down",
    description: "Complete 10 habits total",
    icon: "🎯",
    category: "completion",
    requirement: { type: "totalCompletions", value: 10 },
  },
  {
    id: "half_century",
    name: "Halfway There",
    description: "Complete 50 habits total",
    icon: "⭐",
    category: "completion",
    requirement: { type: "totalCompletions", value: 50 },
  },
  {
    id: "century_club",
    name: "Century Club",
    description: "Complete 100 habits total",
    icon: "💯",
    category: "completion",
    requirement: { type: "totalCompletions", value: 100 },
  },
  {
    id: "five_hundred",
    name: "Unstoppable",
    description: "Complete 500 habits total",
    icon: "🔥",
    category: "completion",
    requirement: { type: "totalCompletions", value: 500 },
  },
  {
    id: "thousand",
    name: "Habit Machine",
    description: "Complete 1,000 habits total",
    icon: "🏆",
    category: "completion",
    requirement: { type: "totalCompletions", value: 1000 },
  },

  // Streak badges
  {
    id: "streak_3",
    name: "Getting Warm",
    description: "Maintain a 3-day streak",
    icon: "🌱",
    category: "streak",
    requirement: { type: "streak", value: 3 },
  },
  {
    id: "streak_7",
    name: "Week Warrior",
    description: "Maintain a 7-day streak",
    icon: "⚔️",
    category: "streak",
    requirement: { type: "streak", value: 7 },
  },
  {
    id: "streak_14",
    name: "Two Week Champion",
    description: "Maintain a 14-day streak",
    icon: "🛡️",
    category: "streak",
    requirement: { type: "streak", value: 14 },
  },
  {
    id: "streak_30",
    name: "Monthly Master",
    description: "Maintain a 30-day streak",
    icon: "👑",
    category: "streak",
    requirement: { type: "streak", value: 30 },
  },
  {
    id: "streak_60",
    name: "Two Month Titan",
    description: "Maintain a 60-day streak",
    icon: "💎",
    category: "streak",
    requirement: { type: "streak", value: 60 },
  },
  {
    id: "streak_100",
    name: "100 Day Legend",
    description: "Maintain a 100-day streak",
    icon: "🌟",
    category: "streak",
    requirement: { type: "streak", value: 100 },
  },

  // XP badges
  {
    id: "xp_100",
    name: "XP Collector",
    description: "Earn 100 XP total",
    icon: "⚡",
    category: "xp",
    requirement: { type: "xp", value: 100 },
  },
  {
    id: "xp_500",
    name: "XP Hunter",
    description: "Earn 500 XP total",
    icon: "🎖️",
    category: "xp",
    requirement: { type: "xp", value: 500 },
  },
  {
    id: "xp_1000",
    name: "XP Master",
    description: "Earn 1,000 XP total",
    icon: "🏅",
    category: "xp",
    requirement: { type: "xp", value: 1000 },
  },
  {
    id: "xp_5000",
    name: "XP Legend",
    description: "Earn 5,000 XP total",
    icon: "✨",
    category: "xp",
    requirement: { type: "xp", value: 5000 },
  },

  // Collection badges (number of habits)
  {
    id: "habits_3",
    name: "Getting Started",
    description: "Add 3 habits to your routine",
    icon: "📋",
    category: "collection",
    requirement: { type: "habitsCount", value: 3 },
  },
  {
    id: "habits_5",
    name: "Habit Builder",
    description: "Add 5 habits to your routine",
    icon: "🧱",
    category: "collection",
    requirement: { type: "habitsCount", value: 5 },
  },
  {
    id: "habits_10",
    name: "Habit Collector",
    description: "Add 10 habits to your routine",
    icon: "📚",
    category: "collection",
    requirement: { type: "habitsCount", value: 10 },
  },

  // Level badges
  {
    id: "level_5",
    name: "Rising Star",
    description: "Reach level 5",
    icon: "🌠",
    category: "special",
    requirement: { type: "level", value: 5 },
  },
  {
    id: "level_10",
    name: "Double Digits",
    description: "Reach level 10",
    icon: "🎆",
    category: "special",
    requirement: { type: "level", value: 10 },
  },
  {
    id: "level_25",
    name: "Quarter Century",
    description: "Reach level 25",
    icon: "🎇",
    category: "special",
    requirement: { type: "level", value: 25 },
  },
  {
    id: "level_50",
    name: "Grandmaster",
    description: "Reach level 50",
    icon: "🏛️",
    category: "special",
    requirement: { type: "level", value: 50 },
  },
];

export const TITLE_DEFINITIONS: TitleDefinition[] = [
  {
    id: "newcomer",
    name: "Newcomer",
    description: "Just getting started on the journey",
    requirements: {},
    priority: 0,
  },
  {
    id: "habit_starter",
    name: "Habit Starter",
    description: "Beginning to build consistent habits",
    requirements: { minHabits: 1, minCompletions: 1 },
    priority: 10,
  },
  {
    id: "habit_enthusiast",
    name: "Habit Enthusiast",
    description: "Actively building multiple habits",
    requirements: { minHabits: 3, minCompletions: 10, minStreak: 3 },
    priority: 20,
  },
  {
    id: "habit_warrior",
    name: "Habit Warrior",
    description: "A dedicated habit practitioner",
    requirements: { minHabits: 5, minCompletions: 50, minStreak: 7, minXp: 500 },
    priority: 30,
  },
  {
    id: "habit_champion",
    name: "Habit Champion",
    description: "Consistently crushing habits every day",
    requirements: { minCompletions: 100, minStreak: 14, minXp: 1000, minLevel: 10 },
    priority: 40,
  },
  {
    id: "habit_master",
    name: "Habit Master",
    description: "A true master of atomic habits",
    requirements: { minCompletions: 500, minStreak: 30, minXp: 5000, minLevel: 25 },
    priority: 50,
  },
  {
    id: "habit_legend",
    name: "Habit Legend",
    description: "A legendary figure in the habit world",
    requirements: { minCompletions: 1000, minStreak: 60, minXp: 10000, minLevel: 50, minBadges: 15 },
    priority: 60,
  },
];

export const STREAK_BONUSES: { days: number; bonus: number; label: string }[] = [
  { days: 3, bonus: 15, label: "3-day streak bonus" },
  { days: 7, bonus: 50, label: "Week streak bonus" },
  { days: 14, bonus: 100, label: "2-week streak bonus" },
  { days: 30, bonus: 250, label: "Monthly streak bonus" },
  { days: 60, bonus: 500, label: "2-month streak bonus" },
  { days: 100, bonus: 1000, label: "100-day streak bonus" },
];

export const STREAK_MULTIPLIERS: { minDays: number; multiplier: number }[] = [
  { minDays: 30, multiplier: 2.0 },
  { minDays: 14, multiplier: 1.5 },
  { minDays: 7, multiplier: 1.25 },
  { minDays: 3, multiplier: 1.1 },
  { minDays: 0, multiplier: 1.0 },
];
