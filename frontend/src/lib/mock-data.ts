// Mock data for development mode (AUTH=dev)

export const mockHabits = [
  {
    _id: "1",
    title: "Morning Stretch",
    description: "5-10 minutes of stretching to wake up your body",
    difficulty: "easy",
    xpReward: 10,
    category: "fitness",
  },
  {
    _id: "2",
    title: "Read 10 Pages",
    description: "Read at least 10 pages of a book",
    difficulty: "easy",
    xpReward: 15,
    category: "learning",
  },
  {
    _id: "3",
    title: "15-Minute Workout",
    description: "Quick 15-minute workout session",
    difficulty: "medium",
    xpReward: 25,
    category: "fitness",
  },
  {
    _id: "4",
    title: "Meditate",
    description: "10 minutes of mindfulness meditation",
    difficulty: "easy",
    xpReward: 15,
    category: "mindfulness",
  },
  {
    _id: "5",
    title: "Drink 8 Glasses of Water",
    description: "Stay hydrated throughout the day",
    difficulty: "easy",
    xpReward: 10,
    category: "health",
  },
  {
    _id: "6",
    title: "No Social Media",
    description: "Avoid social media for the entire day",
    difficulty: "hard",
    xpReward: 50,
    category: "productivity",
  },
  {
    _id: "7",
    title: "Learn a New Word",
    description: "Learn and use a new vocabulary word",
    difficulty: "easy",
    xpReward: 10,
    category: "learning",
  },
  {
    _id: "8",
    title: "Cook a Healthy Meal",
    description: "Prepare a nutritious homemade meal",
    difficulty: "medium",
    xpReward: 20,
    category: "health",
  },
  {
    _id: "9",
    title: "Write in Journal",
    description: "Reflect on your day in a journal",
    difficulty: "easy",
    xpReward: 15,
    category: "mindfulness",
  },
  {
    _id: "10",
    title: "30-Minute Run",
    description: "Go for a 30-minute run or jog",
    difficulty: "hard",
    xpReward: 40,
    category: "fitness",
  },
  {
    _id: "11",
    title: "Practice Gratitude",
    description: "Write down 3 things you're grateful for",
    difficulty: "easy",
    xpReward: 10,
    category: "mindfulness",
  },
  {
    _id: "12",
    title: "Code for 1 Hour",
    description: "Spend an hour on coding practice or projects",
    difficulty: "medium",
    xpReward: 30,
    category: "learning",
  },
  {
    _id: "13",
    title: "Take a Walk",
    description: "15-minute walk outdoors",
    difficulty: "easy",
    xpReward: 10,
    category: "health",
  },
  {
    _id: "14",
    title: "Stretch Before Bed",
    description: "5 minutes of evening stretching",
    difficulty: "easy",
    xpReward: 10,
    category: "fitness",
  },
  {
    _id: "15",
    title: "Deep Breathing",
    description: "5 minutes of deep breathing exercises",
    difficulty: "easy",
    xpReward: 10,
    category: "mindfulness",
  },
];

export interface MockUser {
  id: string;
  name: string;
  email: string;
  password: string;
  level: number;
  xp: number;
  habits: string[]; // habit IDs
}

export interface MockHabitLog {
  id: string;
  userId: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  completedAt: string | null;
  xpAwarded: number;
}

// ============ Helper Functions ============

// Date helper
export function getTodayStr(): string {
  return new Date().toISOString().split("T")[0];
}

function getDateStr(d: Date): string {
  return d.toISOString().split("T")[0];
}

// Helper to get mock users from localStorage
export function getMockUsers(): MockUser[] {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem("mock_users");
  return stored ? JSON.parse(stored) : [];
}

// Helper to save mock users to localStorage
export function saveMockUsers(users: MockUser[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("mock_users", JSON.stringify(users));
}

// Helper to get current mock user
export function getMockCurrentUser(): MockUser | null {
  if (typeof window === "undefined") return null;
  const stored = localStorage.getItem("mock_current_user");
  return stored ? JSON.parse(stored) : null;
}

// Helper to save current mock user
export function saveMockCurrentUser(user: MockUser | null): void {
  if (typeof window === "undefined") return;
  if (user) {
    localStorage.setItem("mock_current_user", JSON.stringify(user));
    // Also update in users list
    const users = getMockUsers();
    const index = users.findIndex((u) => u.id === user.id);
    if (index >= 0) {
      users[index] = user;
      saveMockUsers(users);
    }
  } else {
    localStorage.removeItem("mock_current_user");
  }
}

// Get user's habits with full data
export function getUserHabitsWithData(user: MockUser) {
  return mockHabits.filter((h) => user.habits.includes(h._id));
}

// ============ Habit Logs (Daily Tracking) ============

export function getMockHabitLogs(): MockHabitLog[] {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem("mock_habit_logs");
  return stored ? JSON.parse(stored) : [];
}

export function saveMockHabitLogs(logs: MockHabitLog[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("mock_habit_logs", JSON.stringify(logs));
}

// Complete a habit for a date
export function mockCompleteHabit(
  userId: string,
  habitId: string,
  date?: string
): { log: MockHabitLog; xpEarned: number } {
  const targetDate = date || getTodayStr();
  const logs = getMockHabitLogs();

  // Check if already completed
  const existing = logs.find(
    (l) => l.userId === userId && l.habitId === habitId && l.date === targetDate
  );
  if (existing && existing.completed) {
    return { log: existing, xpEarned: 0 };
  }

  const habit = mockHabits.find((h) => h._id === habitId);
  const xpReward = habit?.xpReward || 10;

  const log: MockHabitLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    userId,
    habitId,
    date: targetDate,
    completed: true,
    completedAt: new Date().toISOString(),
    xpAwarded: xpReward,
  };

  if (existing) {
    const idx = logs.indexOf(existing);
    logs[idx] = log;
  } else {
    logs.push(log);
  }

  saveMockHabitLogs(logs);

  // Award XP
  const user = getMockCurrentUser();
  if (user) {
    user.xp += xpReward;
    user.level = Math.floor(user.xp / 100) + 1;
    saveMockCurrentUser(user);
  }

  return { log, xpEarned: xpReward };
}

// Uncomplete a habit for a date
export function mockUncompleteHabit(
  userId: string,
  habitId: string,
  date?: string
): { xpDeducted: number } {
  const targetDate = date || getTodayStr();
  const logs = getMockHabitLogs();

  const idx = logs.findIndex(
    (l) =>
      l.userId === userId &&
      l.habitId === habitId &&
      l.date === targetDate &&
      l.completed
  );

  if (idx === -1) {
    return { xpDeducted: 0 };
  }

  const xpDeducted = logs[idx].xpAwarded;
  logs.splice(idx, 1);
  saveMockHabitLogs(logs);

  // Deduct XP
  const user = getMockCurrentUser();
  if (user) {
    user.xp = Math.max(0, user.xp - xpDeducted);
    user.level = Math.floor(user.xp / 100) + 1;
    saveMockCurrentUser(user);
  }

  return { xpDeducted };
}

// Get today's habits with completion status
export function getMockTodayHabits(userId: string) {
  const user = getMockCurrentUser();
  if (!user) return { habits: [], completedCount: 0, totalCount: 0 };

  const today = getTodayStr();
  const logs = getMockHabitLogs();
  const userHabits = getUserHabitsWithData(user);

  const habits = userHabits.map((h) => {
    const log = logs.find(
      (l) => l.userId === userId && l.habitId === h._id && l.date === today && l.completed
    );
    return { ...h, completed: !!log };
  });

  return {
    date: today,
    habits,
    completedCount: habits.filter((h) => h.completed).length,
    totalCount: habits.length,
  };
}

// Get logs for date range
export function getMockLogs(userId: string, startDate: string, endDate: string) {
  const logs = getMockHabitLogs();
  return logs.filter(
    (l) =>
      l.userId === userId &&
      l.completed &&
      l.date >= startDate &&
      l.date <= endDate
  );
}

// Calculate streak
export function getMockStreak(userId: string) {
  const user = getMockCurrentUser();
  if (!user || user.habits.length === 0) {
    return { currentStreak: 0, longestStreak: 0, totalCompletions: 0 };
  }

  const totalHabits = user.habits.length;
  const logs = getMockHabitLogs().filter(
    (l) => l.userId === userId && l.completed
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;

  for (let i = 0; i < 365; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(today.getDate() - i);
    const dateStr = getDateStr(checkDate);

    const dayCompletions = logs.filter((l) => l.date === dateStr).length;
    const threshold = Math.ceil(totalHabits * 0.5);
    const dayCompleted = dayCompletions >= threshold;

    if (i === 0 && !dayCompleted) {
      continue; // Skip today if not done yet
    }

    if (dayCompleted) {
      if (i <= 1 || currentStreak > 0) {
        currentStreak++;
      }
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      if (currentStreak > 0) break;
      tempStreak = 0;
    }
  }

  return {
    currentStreak,
    longestStreak,
    totalCompletions: logs.length,
  };
}

// Weekly analytics
export function getMockWeeklyAnalytics(userId: string) {
  const user = getMockCurrentUser();
  if (!user || user.habits.length === 0) {
    return { days: [], weeklyCompletionRate: 0, totalCompleted: 0, totalPossible: 0 };
  }

  const totalHabits = user.habits.length;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayOfWeek = today.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const logs = getMockHabitLogs().filter(
    (l) => l.userId === userId && l.completed
  );

  let totalCompleted = 0;
  const days = dayNames.map((day, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = getDateStr(d);
    const dayLogs = logs.filter((l) => l.date === dateStr);
    const completed = dayLogs.length;
    totalCompleted += completed;

    return {
      date: dateStr,
      day,
      completed,
      total: totalHabits,
      rate: totalHabits > 0 ? Math.round((completed / totalHabits) * 100) : 0,
    };
  });

  const totalPossible = totalHabits * 7;
  return {
    days,
    weeklyCompletionRate: totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0,
    totalCompleted,
    totalPossible,
  };
}

// Monthly analytics
export function getMockMonthlyAnalytics(userId: string, month?: number, year?: number) {
  const user = getMockCurrentUser();
  if (!user || user.habits.length === 0) {
    return {
      month: month || new Date().getMonth() + 1,
      year: year || new Date().getFullYear(),
      days: [],
      monthlyCompletionRate: 0,
      totalCompleted: 0,
      totalPossible: 0,
    };
  }

  const totalHabits = user.habits.length;
  const now = new Date();
  const targetMonth = month ? month - 1 : now.getMonth();
  const targetYear = year || now.getFullYear();

  const firstDay = new Date(targetYear, targetMonth, 1);
  const lastDay = new Date(targetYear, targetMonth + 1, 0);

  const logs = getMockHabitLogs().filter(
    (l) => l.userId === userId && l.completed
  );

  let totalCompleted = 0;
  const days = [];

  for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
    const dateStr = getDateStr(d);
    const dayLogs = logs.filter((l) => l.date === dateStr);
    const completed = dayLogs.length;
    totalCompleted += completed;

    days.push({
      date: dateStr,
      completed,
      total: totalHabits,
      rate: totalHabits > 0 ? Math.round((completed / totalHabits) * 100) : 0,
    });
  }

  const totalPossible = totalHabits * days.length;

  return {
    month: targetMonth + 1,
    year: targetYear,
    days,
    monthlyCompletionRate: totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0,
    totalCompleted,
    totalPossible,
  };
}

// Per-habit analytics
export function getMockHabitAnalytics(userId: string) {
  const user = getMockCurrentUser();
  if (!user) return { habitStats: [], period: "30 days" };

  const userHabits = getUserHabitsWithData(user);
  const logs = getMockHabitLogs().filter(
    (l) => l.userId === userId && l.completed
  );

  // Last 30 days
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  const startStr = getDateStr(thirtyDaysAgo);
  const endStr = getDateStr(today);

  const recentLogs = logs.filter((l) => l.date >= startStr && l.date <= endStr);

  const habitStats = userHabits
    .map((habit) => {
      const habitLogs = recentLogs.filter((l) => l.habitId === habit._id);
      return {
        habitId: habit._id,
        title: habit.title,
        category: habit.category,
        difficulty: habit.difficulty,
        completionCount: habitLogs.length,
        completionRate: Math.round((habitLogs.length / 30) * 100),
        xpEarned: habitLogs.reduce((sum, l) => sum + l.xpAwarded, 0),
      };
    })
    .sort((a, b) => b.completionRate - a.completionRate);

  return { habitStats, period: "30 days" };
}

// Overview analytics
export function getMockOverview(userId: string) {
  const user = getMockCurrentUser();
  if (!user) {
    return {
      todayCompleted: 0,
      todayTotal: 0,
      todayRate: 0,
      weekCompleted: 0,
      weekTotal: 0,
      weekRate: 0,
      lastWeekCompleted: 0,
      weekChange: 0,
      totalXpEarned: 0,
      totalCompletions: 0,
      level: 1,
      xp: 0,
    };
  }

  const totalHabits = user.habits.length;
  const today = getTodayStr();
  const logs = getMockHabitLogs().filter(
    (l) => l.userId === userId && l.completed
  );

  // Today
  const todayCompleted = logs.filter((l) => l.date === today).length;

  // This week
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  const mondayStr = getDateStr(monday);

  const weekCompleted = logs.filter(
    (l) => l.date >= mondayStr && l.date <= today
  ).length;

  // Last week
  const lastMonday = new Date(monday);
  lastMonday.setDate(lastMonday.getDate() - 7);
  const lastSunday = new Date(monday);
  lastSunday.setDate(lastSunday.getDate() - 1);
  const lastMondayStr = getDateStr(lastMonday);
  const lastSundayStr = getDateStr(lastSunday);

  const lastWeekCompleted = logs.filter(
    (l) => l.date >= lastMondayStr && l.date <= lastSundayStr
  ).length;

  const totalXpEarned = logs.reduce((sum, l) => sum + l.xpAwarded, 0);

  return {
    todayCompleted,
    todayTotal: totalHabits,
    todayRate: totalHabits > 0 ? Math.round((todayCompleted / totalHabits) * 100) : 0,
    weekCompleted,
    weekTotal: totalHabits * 7,
    weekRate: totalHabits > 0 ? Math.round((weekCompleted / (totalHabits * 7)) * 100) : 0,
    lastWeekCompleted,
    weekChange: weekCompleted - lastWeekCompleted,
    totalXpEarned,
    totalCompletions: logs.length,
    level: user.level,
    xp: user.xp,
  };
}

// Mock leaderboard
export function getMockLeaderboard(currentUserId: string) {
  const users = getMockUsers();
  const logs = getMockHabitLogs();

  const leaderboard = users
    .map((u, _idx) => {
      const userLogs = logs.filter((l) => l.userId === u.id && l.completed);
      return {
        rank: 0,
        userId: u.id,
        name: u.name,
        level: u.level,
        xp: u.xp,
        title: "Newcomer",
        habitsCount: u.habits.length,
        totalCompletions: userLogs.length,
        badgeCount: 0,
        isCurrentUser: u.id === currentUserId,
      };
    })
    .sort((a, b) => b.xp - a.xp)
    .map((u, idx) => ({ ...u, rank: idx + 1 }));

  // If leaderboard is empty or has only 1 user, add some demo entries
  if (leaderboard.length < 4) {
    const demoUsers = [
      { name: "Sarah", level: 5, xp: 480, totalCompletions: 45 },
      { name: "Lucas", level: 4, xp: 350, totalCompletions: 38 },
      { name: "Mia", level: 3, xp: 260, totalCompletions: 28 },
      { name: "Alex", level: 2, xp: 165, totalCompletions: 18 },
    ];

    const existing = leaderboard.length;
    demoUsers.slice(0, 4 - existing).forEach((demo, i) => {
      leaderboard.push({
        rank: existing + i + 1,
        userId: `demo_${i}`,
        name: demo.name,
        level: demo.level,
        xp: demo.xp,
        title: "Habit Enthusiast",
        habitsCount: 5,
        totalCompletions: demo.totalCompletions,
        badgeCount: Math.floor(demo.level * 1.5),
        isCurrentUser: false,
      });
    });

    // Re-sort and re-rank
    leaderboard.sort((a, b) => b.xp - a.xp);
    leaderboard.forEach((u, idx) => (u.rank = idx + 1));
  }

  return { leaderboard, currentUserRank: null, totalUsers: leaderboard.length };
}
