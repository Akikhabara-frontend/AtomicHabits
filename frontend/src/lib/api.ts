import {
  mockHabits,
  getMockUsers,
  saveMockUsers,
  getMockCurrentUser,
  saveMockCurrentUser,
  getUserHabitsWithData,
  mockCompleteHabit,
  mockUncompleteHabit,
  getMockTodayHabits,
  getMockLogs,
  getMockStreak,
  getMockWeeklyAnalytics,
  getMockMonthlyAnalytics,
  getMockHabitAnalytics,
  getMockOverview,
  getMockLeaderboard,
  type MockUser,
} from "./mock-data";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const IS_DEV_AUTH = process.env.NEXT_PUBLIC_AUTH === "dev";

type RequestMethod = "GET" | "POST" | "PUT" | "DELETE";

interface RequestOptions {
  method?: RequestMethod;
  body?: Record<string, unknown>;
  token?: string;
  timeoutMs?: number;
}

const FETCH_TIMEOUT_MS = 12000;
const CHAT_TIMEOUT_MS = 60000; // 60 seconds for chat requests (RAG takes longer)

async function request<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, token, timeoutMs } = options;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs ?? FETCH_TIMEOUT_MS);

  const config: RequestInit = {
    method,
    headers,
    signal: controller.signal,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, config);
  } catch (err) {
    clearTimeout(timeoutId);
    const msg =
      err instanceof Error ? err.message : "Network error";
    if (msg.includes("abort")) {
      throw new Error("Request timed out. Please try again.");
    }
    throw new Error("Connection failed. Is the backend running?");
  }
  clearTimeout(timeoutId);

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error(response.ok ? "Invalid response" : "Server error");
  }

  if (!response.ok) {
    const errorData = data as { error?: string; details?: string };
    const errorMessage = errorData.details 
      ? `${errorData.error || "Error"}: ${errorData.details}`
      : errorData.error || "Something went wrong";
    throw new Error(errorMessage);
  }

  return data as T;
}

// Generate a simple mock token
function generateMockToken(userId: string): string {
  return `mock_token_${userId}_${Date.now()}`;
}

// ============ Auth API ============
export const authApi = {
  register: async (name: string, email: string, password: string) => {
    if (IS_DEV_AUTH) {
      const users = getMockUsers();

      if (users.find((u) => u.email === email.toLowerCase())) {
        throw new Error("Email already registered");
      }

      const newUser: MockUser = {
        id: `user_${Date.now()}`,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password,
        level: 1,
        xp: 0,
        habits: [],
      };

      users.push(newUser);
      saveMockUsers(users);
      saveMockCurrentUser(newUser);

      const token = generateMockToken(newUser.id);
      localStorage.setItem("token", token);

      return {
        token,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          level: newUser.level,
          xp: newUser.xp,
        },
      };
    }

    return request<{
      token: string;
      user: { id: string; name: string; email: string; level: number; xp: number };
    }>("/auth/register", {
      method: "POST",
      body: { name, email, password },
    });
  },

  login: async (email: string, password: string) => {
    if (IS_DEV_AUTH) {
      const users = getMockUsers();
      const user = users.find(
        (u) => u.email === email.toLowerCase() && u.password === password
      );

      if (!user) {
        throw new Error("Invalid credentials");
      }

      saveMockCurrentUser(user);
      const token = generateMockToken(user.id);
      localStorage.setItem("token", token);

      return {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          level: user.level,
          xp: user.xp,
        },
      };
    }

    return request<{
      token: string;
      user: { id: string; name: string; email: string; level: number; xp: number };
    }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
  },
};

// ============ User API ============
export const userApi = {
  getProfile: async (token: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          level: user.level,
          xp: user.xp,
          habits: getUserHabitsWithData(user),
        },
      };
    }

    return request<{
      user: {
        id: string;
        name: string;
        email: string;
        level: number;
        xp: number;
        habits: {
          _id: string;
          title: string;
          description: string;
          difficulty: string;
          xpReward: number;
          category: string;
        }[];
      };
    }>("/user/profile", { token });
  },

  updateProfile: async (token: string, data: { name?: string }) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");

      if (data.name) {
        user.name = data.name;
      }
      saveMockCurrentUser(user);

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          level: user.level,
          xp: user.xp,
        },
      };
    }

    return request<{
      user: { id: string; name: string; email: string; level: number; xp: number };
    }>("/user/profile", {
      method: "PUT",
      body: data,
      token,
    });
  },

  addHabit: async (
    token: string,
    habitId: string,
    options?: { frequencyType?: "daily" | "weekly"; targetCount?: number }
  ) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");

      if (!user.habits.includes(habitId)) {
        user.habits.push(habitId);
        saveMockCurrentUser(user);
      }

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          level: user.level,
          xp: user.xp,
          habits: getUserHabitsWithData(user),
        },
      };
    }

    return request<{
      user: {
        id: string;
        name: string;
        email: string;
        level: number;
        xp: number;
        habits: Array<{
          _id: string;
          title: string;
          description: string;
          difficulty: string;
          xpReward: number;
          category: string;
          frequencyType?: string;
          targetCount?: number;
        }>;
      };
    }>("/user/habits", {
      method: "POST",
      body: { habitId, ...options },
      token,
    });
  },

  updateHabitPreferences: async (
    token: string,
    habitId: string,
    data: { frequencyType?: "daily" | "weekly"; targetCount?: number }
  ) => {
    if (IS_DEV_AUTH) {
      return { frequencyType: data.frequencyType ?? "daily", targetCount: data.targetCount ?? 1 };
    }
    return request<{ frequencyType: string; targetCount: number }>(
      `/user/habits/${habitId}/preferences`,
      { method: "PUT", body: data, token }
    );
  },

  removeHabit: async (token: string, habitId: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");

      user.habits = user.habits.filter((id) => id !== habitId);
      saveMockCurrentUser(user);

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          level: user.level,
          xp: user.xp,
          habits: getUserHabitsWithData(user),
        },
      };
    }

    return request<{
      user: {
        id: string;
        name: string;
        email: string;
        level: number;
        xp: number;
        habits: {
          _id: string;
          title: string;
          description: string;
          difficulty: string;
          xpReward: number;
          category: string;
        }[];
      };
    }>(`/user/habits/${habitId}`, {
      method: "DELETE",
      token,
    });
  },

  addXp: async (token: string, amount: number) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");

      user.xp += amount;
      const newLevel = Math.floor(user.xp / 100) + 1;
      const leveledUp = newLevel > user.level;
      user.level = newLevel;
      saveMockCurrentUser(user);

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          level: user.level,
          xp: user.xp,
        },
        leveledUp,
      };
    }

    return request<{
      user: { id: string; name: string; email: string; level: number; xp: number };
      leveledUp: boolean;
    }>("/user/xp", {
      method: "POST",
      body: { amount },
      token,
    });
  },
};

// ============ Habits API ============
export const habitsApi = {
  getAll: async () => {
    if (IS_DEV_AUTH) {
      return { habits: mockHabits };
    }

    try {
      const data = await request<{
        habits: {
          _id: string;
          title: string;
          description: string;
          difficulty: string;
          xpReward: number;
          category: string;
        }[];
      }>("/habits");
      // Fallback to mock habits if API returns empty (e.g. before first request seeds DB)
      if (!data.habits || data.habits.length === 0) {
        return { habits: mockHabits };
      }
      return data;
    } catch {
      return { habits: mockHabits };
    }
  },

  getById: async (id: string) => {
    if (IS_DEV_AUTH) {
      const habit = mockHabits.find((h) => h._id === id);
      if (!habit) throw new Error("Habit not found");
      return { habit };
    }

    return request<{
      habit: {
        _id: string;
        title: string;
        description: string;
        difficulty: string;
        xpReward: number;
        category: string;
      };
    }>(`/habits/${id}`);
  },

  create: async (
    token: string,
    data: {
      title: string;
      description?: string;
      difficulty?: string;
      category?: string;
      xpReward?: number;
    }
  ) => {
    if (IS_DEV_AUTH) {
      const newHabit = {
        _id: `custom_${Date.now()}`,
        title: data.title,
        description: data.description || "",
        difficulty: data.difficulty || "easy",
        category: data.category || "general",
        xpReward: data.xpReward || 10,
      };
      return { habit: newHabit };
    }

    return request<{
      habit: {
        _id: string;
        title: string;
        description: string;
        difficulty: string;
        xpReward: number;
        category: string;
      };
    }>("/habits", {
      method: "POST",
      body: data,
      token,
    });
  },

  update: async (
    token: string,
    id: string,
    data: {
      title?: string;
      description?: string;
      difficulty?: string;
      category?: string;
      xpReward?: number;
    }
  ) => {
    if (IS_DEV_AUTH) {
      const habit = mockHabits.find((h) => h._id === id);
      if (!habit) throw new Error("Habit not found");
      return { habit: { ...habit, ...data } };
    }

    return request<{
      habit: {
        _id: string;
        title: string;
        description: string;
        difficulty: string;
        xpReward: number;
        category: string;
      };
    }>(`/habits/${id}`, {
      method: "PUT",
      body: data,
      token,
    });
  },

  delete: async (token: string, id: string) => {
    if (IS_DEV_AUTH) {
      return { message: "Habit deleted successfully" };
    }

    return request<{ message: string }>(`/habits/${id}`, {
      method: "DELETE",
      token,
    });
  },

  getByCategory: async (category: string) => {
    if (IS_DEV_AUTH) {
      const filtered = mockHabits.filter((h) => h.category === category);
      return { habits: filtered };
    }

    return request<{
      habits: {
        _id: string;
        title: string;
        description: string;
        difficulty: string;
        xpReward: number;
        category: string;
      }[];
    }>(`/habits/category/${category}`);
  },
};

// ============ Tracking API ============
export const trackingApi = {
  completeHabit: async (token: string, habitId: string, date?: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");

      const result = mockCompleteHabit(user.id, habitId, date);
      const updatedUser = getMockCurrentUser()!;

      return {
        log: result.log,
        xpEarned: result.xpEarned,
        leveledUp: false,
        user: { level: updatedUser.level, xp: updatedUser.xp },
      };
    }

    return request<{
      log: unknown;
      xpEarned: number;
      leveledUp: boolean;
      user: { level: number; xp: number };
    }>("/tracking/complete", {
      method: "POST",
      body: { habitId, date },
      token,
    });
  },

  uncompleteHabit: async (token: string, habitId: string, date?: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");

      const result = mockUncompleteHabit(user.id, habitId, date);
      const updatedUser = getMockCurrentUser()!;

      return {
        message: "Habit uncompleted",
        xpDeducted: result.xpDeducted,
        user: { level: updatedUser.level, xp: updatedUser.xp },
      };
    }

    return request<{
      message: string;
      xpDeducted: number;
      user: { level: number; xp: number };
    }>("/tracking/uncomplete", {
      method: "POST",
      body: { habitId, date },
      token,
    });
  },

  getToday: async (token: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      return getMockTodayHabits(user.id);
    }

    return request<{
      date: string;
      habits: {
        _id: string;
        title: string;
        description: string;
        difficulty: string;
        xpReward: number;
        category: string;
        completed: boolean;
      }[];
      completedCount: number;
      totalCount: number;
    }>("/tracking/today", { token });
  },

  getLogs: async (token: string, startDate: string, endDate: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      const logs = getMockLogs(user.id, startDate, endDate);
      return { logs };
    }

    return request<{ logs: unknown[] }>(
      `/tracking/logs?startDate=${startDate}&endDate=${endDate}`,
      { token }
    );
  },

  getStreak: async (token: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      return getMockStreak(user.id);
    }

    return request<{
      currentStreak: number;
      longestStreak: number;
      totalCompletions: number;
    }>("/tracking/streak", { token });
  },
};

// ============ Analytics API ============
export const analyticsApi = {
  getWeekly: async (token: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      return getMockWeeklyAnalytics(user.id);
    }

    return request<{
      days: {
        date: string;
        day: string;
        completed: number;
        total: number;
        rate: number;
      }[];
      weeklyCompletionRate: number;
      totalCompleted: number;
      totalPossible: number;
    }>("/analytics/weekly", { token });
  },

  getMonthly: async (token: string, month?: number, year?: number) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      return getMockMonthlyAnalytics(user.id, month, year);
    }

    let url = "/analytics/monthly";
    const params: string[] = [];
    if (month) params.push(`month=${month}`);
    if (year) params.push(`year=${year}`);
    if (params.length > 0) url += `?${params.join("&")}`;

    return request<{
      month: number;
      year: number;
      days: {
        date: string;
        completed: number;
        total: number;
        rate: number;
      }[];
      monthlyCompletionRate: number;
      totalCompleted: number;
      totalPossible: number;
    }>(url, { token });
  },

  getHabitStats: async (token: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      return getMockHabitAnalytics(user.id);
    }

    return request<{
      habitStats: {
        habitId: string;
        title: string;
        category: string;
        difficulty: string;
        completionCount: number;
        completionRate: number;
        xpEarned: number;
      }[];
      period: string;
    }>("/analytics/habits", { token });
  },

  getOverview: async (token: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      return getMockOverview(user.id);
    }

    return request<{
      todayCompleted: number;
      todayTotal: number;
      todayRate: number;
      weekCompleted: number;
      weekTotal: number;
      weekRate: number;
      lastWeekCompleted: number;
      weekChange: number;
      totalXpEarned: number;
      totalCompletions: number;
      level: number;
      xp: number;
    }>("/analytics/overview", { token });
  },
};

// ============ Preferences API ============
export const preferencesApi = {
  getSchedule: async (token: string) => {
    if (IS_DEV_AUTH) {
      return {
        wakeTime: "07:00",
        sleepTime: "23:00",
        freeTimeSlots: [
          { start: "07:00", end: "08:00", label: "Morning" },
          { start: "12:00", end: "13:00", label: "Lunch break" },
          { start: "18:00", end: "22:00", label: "Evening" },
        ],
        goals: ["general"],
        preferredHabitDuration: 15,
        timezone: undefined,
      };
    }
    return request<{
      wakeTime: string;
      sleepTime: string;
      freeTimeSlots: { start: string; end: string; label?: string }[];
      goals: string[];
      preferredHabitDuration: number;
      timezone?: string;
    }>("/preferences/schedule", { token });
  },

  updateSchedule: async (
    token: string,
    data: {
      wakeTime?: string;
      sleepTime?: string;
      freeTimeSlots?: { start: string; end: string; label?: string }[];
      goals?: string[];
      preferredHabitDuration?: number;
      timezone?: string;
    }
  ) => {
    if (IS_DEV_AUTH) {
      return preferencesApi.getSchedule(token);
    }
    return request<{
      wakeTime: string;
      sleepTime: string;
      freeTimeSlots: { start: string; end: string; label?: string }[];
      goals: string[];
      preferredHabitDuration: number;
      timezone?: string;
    }>("/preferences/schedule", {
      method: "PUT",
      body: data,
      token,
    });
  },
};

// ============ AI API ============
export const aiApi = {
  getSchedule: async (token: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      const habits = getUserHabitsWithData(user);
      if (habits.length === 0) {
        return { schedule: [], message: "Add habits to generate a schedule." };
      }
      const slots = [
        { start: "07:00", end: "08:00", label: "Morning" },
        { start: "12:00", end: "13:00", label: "Lunch break" },
        { start: "18:00", end: "22:00", label: "Evening" },
      ];
      let slotIdx = 0;
      let mins = 0;
      const schedule = habits.map((h, i) => {
        const slot = slots[slotIdx % slots.length];
        const [sh, sm] = slot.start.split(":").map(Number);
        const startMins = sh * 60 + sm + mins;
        const hh = Math.floor(startMins / 60);
        const mm = startMins % 60;
        const time = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
        mins += 20;
        if (mins >= 60) {
          mins = 0;
          slotIdx++;
        }
        return {
          habitId: h._id,
          title: h.title,
          category: h.category,
          difficulty: h.difficulty,
          durationMinutes: 15,
          scheduledTime: time,
          timeSlotLabel: slot.label,
          tip: undefined,
        };
      });
      return { schedule };
    }
    return request<{
      schedule: Array<{
        habitId: string;
        title: string;
        category: string;
        difficulty: string;
        durationMinutes: number;
        scheduledTime: string;
        timeSlotLabel?: string;
        tip?: string;
      }>;
      message?: string;
    }>("/ai/schedule", { token });
  },

  getWeeklyReport: async (token: string) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      const streak = getMockStreak(user.id);
      const habitStats = getMockHabitAnalytics(user.id);
      const weekly = getMockWeeklyAnalytics(user.id);
      const habits = habitStats.habitStats;
      const overallScore = weekly.weeklyCompletionRate;

      return {
        title: "Weekly Habit Report",
        generatedAt: new Date().toISOString(),
        userName: user.name,
        periodLabel: "This Week",
        overallScore,
        summaryParagraph: `You completed ${weekly.totalCompleted} out of ${weekly.totalPossible} habit slots this week (${overallScore}%). ${streak.currentStreak > 0 ? `Your ${streak.currentStreak}-day streak shows real commitment!` : "Start fresh and build consistency this week."}`,
        performanceBreakdown: habits.map((h) => ({
          habitTitle: h.title,
          category: h.category,
          completionRate: h.completionRate,
          rating: h.completionRate >= 80 ? "Excellent" : h.completionRate >= 50 ? "Good" : h.completionRate >= 20 ? "Needs Work" : "Critical",
          insight: h.completionRate >= 80 ? "Strong consistency!" : h.completionRate >= 50 ? "Room to improve." : "Consider reducing friction.",
        })),
        streakAnalysis: streak.currentStreak > 0
          ? `You're on a ${streak.currentStreak}-day streak (longest: ${streak.longestStreak}). Keep it up!`
          : "No active streak. Start fresh tomorrow!",
        categoryBreakdown: [] as Array<{ category: string; avgRate: number; verdict: string }>,
        topStrengths: habits.filter((h) => h.completionRate >= 60).slice(0, 2).map((h) => `${h.title} (${h.completionRate}%)`),
        areasToImprove: habits.filter((h) => h.completionRate < 50).slice(0, 2).map((h) => `${h.title} (${h.completionRate}%)`),
        improvementTips: [
          { tip: "Stack a weak habit onto a strong one", reason: "Habit stacking uses existing routines as cues." },
          { tip: "Use the Two-Minute Rule", reason: "Making habits trivially small removes friction." },
          { tip: "Design your environment", reason: "Environment design is the most powerful lever for change." },
        ],
        weeklyCompletionData: weekly.days.map((d) => ({ day: d.day, rate: d.rate })),
        motivationalClosing: "You're 1% better every day you show up. Small habits, remarkable results.",
      };
    }

    return request<{
      title: string;
      generatedAt: string;
      userName: string;
      periodLabel: string;
      overallScore: number;
      summaryParagraph: string;
      performanceBreakdown: Array<{
        habitTitle: string;
        category: string;
        completionRate: number;
        rating: string;
        insight: string;
      }>;
      streakAnalysis: string;
      categoryBreakdown: Array<{ category: string; avgRate: number; verdict: string }>;
      topStrengths: string[];
      areasToImprove: string[];
      improvementTips: Array<{ tip: string; reason: string }>;
      weeklyCompletionData: Array<{ day: string; rate: number }>;
      motivationalClosing: string;
    }>("/ai/weekly-report", { token, timeoutMs: 60000 });
  },

  downloadWeeklyReportPdf: async (token: string) => {
    const headers: HeadersInit = {
      Authorization: `Bearer ${token}`,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    let response: Response;
    try {
      response = await fetch(`${API_URL}/ai/weekly-report/pdf`, {
        method: "GET",
        headers,
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timeoutId);
      const msg = err instanceof Error ? err.message : "Network error";
      if (msg.includes("abort")) {
        throw new Error("Request timed out. Please try again.");
      }
      throw new Error("Connection failed. Is the backend running?");
    }
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error("Failed to generate PDF report");
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `weekly-report-${new Date().toISOString().split("T")[0]}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  getAnalysis: async (token: string, period?: number) => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      const streak = getMockStreak(user.id);
      const habitStats = getMockHabitAnalytics(user.id);
      const completed = habitStats.habitStats.filter((s) => s.completionCount > 0);
      const missed = habitStats.habitStats.filter((s) => s.completionCount === 0);
      return {
        summary: `You completed ${habitStats.habitStats.reduce((s, h) => s + h.completionCount, 0)} habits in the last 30 days. ${
          streak.currentStreak > 0 ? `Your ${streak.currentStreak}-day streak shows commitment!` : ""
        }`,
        patterns: completed.length > 0
          ? [`You're consistent with: ${completed.slice(0, 2).map((h) => h.title).join(", ")}.`]
          : ["Keep tracking to discover your patterns."],
        recommendations: [
          "Try habit stacking: attach a missed habit to one you already do daily.",
          "Make it 2 minutes: reduce the barrier for difficult habits.",
          "1% better every day = 37x better in a year. You're on your way!",
        ],
        motivationalTip: "1% better every day = 37x better in a year. You're on your way!",
      };
    }
    const url = period ? `/ai/analysis?period=${period}` : "/ai/analysis";
    return request<{
      summary: string;
      patterns: string[];
      recommendations: string[];
      motivationalTip: string;
    }>(url, { token });
  },
};

// ============ Leaderboard API ============
export const leaderboardApi = {
  getLeaderboard: async (token: string, sortBy?: "xp" | "completions") => {
    if (IS_DEV_AUTH) {
      const user = getMockCurrentUser();
      if (!user) throw new Error("Not authenticated");
      return getMockLeaderboard(user.id);
    }

    const url = sortBy ? `/leaderboard?sortBy=${sortBy}` : "/leaderboard";
    return request<{
      leaderboard: {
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
      }[];
      currentUserRank: {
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
      } | null;
      totalUsers: number;
    }>(url, { token });
  },
};

// ============ Gamification API ============
export const gamificationApi = {
  getProfile: async (token: string) => {
    if (IS_DEV_AUTH) {
      return {
        currentTitle: "Newcomer",
        badges: [],
        titles: [],
        stats: {
          totalXp: 0,
          level: 1,
          currentStreak: 0,
          longestStreak: 0,
          totalCompletions: 0,
          habitsCount: 0,
          badgesEarned: 0,
          totalBadges: 0,
          streakMultiplier: 1.0,
        },
      };
    }

    return request<{
      currentTitle: string;
      badges: Array<{
        id: string;
        name: string;
        description: string;
        icon: string;
        category: string;
        earned: boolean;
        earnedAt: string | null;
        requirement: { type: string; value: number };
      }>;
      titles: Array<{
        id: string;
        name: string;
        description: string;
        unlocked: boolean;
        priority: number;
      }>;
      stats: {
        totalXp: number;
        level: number;
        currentStreak: number;
        longestStreak: number;
        totalCompletions: number;
        habitsCount: number;
        badgesEarned: number;
        totalBadges: number;
        streakMultiplier: number;
      };
    }>("/gamification/profile", { token });
  },

  checkBadges: async (token: string) => {
    if (IS_DEV_AUTH) {
      return { newBadges: [] };
    }

    return request<{
      newBadges: Array<{
        badgeId: string;
        name: string;
        icon: string;
        description: string;
      }>;
    }>("/gamification/check-badges", { method: "POST", token });
  },
};

// ============ Book API ============
export const bookApi = {
  getBook: async () => {
    if (IS_DEV_AUTH) {
      // Mock book data for dev mode
      return {
        book: {
          _id: "book_1",
          title: "Atomic Habits",
          author: "James Clear",
          chapters: [
            {
              chapterNumber: 1,
              title: "The Surprising Power of Atomic Habits",
              pages: [
                {
                  pageNumber: 1,
                  content: "Small changes that seem insignificant at first glance will compound into remarkable results...",
                },
              ],
            },
          ],
        },
      };
    }

    return request<{
      book: {
        _id: string;
        title: string;
        author: string;
        chapters: {
          chapterNumber: number;
          title: string;
          pages: {
            pageNumber: number;
            content: string;
          }[];
        }[];
      };
    }>("/book");
  },

  getChapter: async (chapterNumber: number) => {
    if (IS_DEV_AUTH) {
      return {
        chapter: {
          chapterNumber: 1,
          title: "The Surprising Power of Atomic Habits",
          pages: [
            {
              pageNumber: 1,
              content: "Small changes that seem insignificant...",
            },
          ],
        },
        bookTitle: "Atomic Habits",
        bookAuthor: "James Clear",
      };
    }

    return request<{
      chapter: {
        chapterNumber: number;
        title: string;
        pages: {
          pageNumber: number;
          content: string;
        }[];
      };
      bookTitle: string;
      bookAuthor: string;
    }>(`/book/chapter/${chapterNumber}`);
  },

  getPage: async (chapterNumber: number, pageNumber: number) => {
    if (IS_DEV_AUTH) {
      return {
        page: {
          pageNumber: 1,
          content: "Small changes that seem insignificant at first glance will compound into remarkable results...",
        },
        chapter: {
          chapterNumber: 1,
          title: "The Surprising Power of Atomic Habits",
        },
        bookTitle: "Atomic Habits",
        bookAuthor: "James Clear",
      };
    }

    return request<{
      page: {
        pageNumber: number;
        content: string;
      };
      chapter: {
        chapterNumber: number;
        title: string;
      };
      bookTitle: string;
      bookAuthor: string;
    }>(`/book/chapter/${chapterNumber}/page/${pageNumber}`);
  },

  search: async (token: string, query: string, limit?: number) => {
    if (IS_DEV_AUTH) {
      // Mock search results
      return {
        results: [
          {
            text: "Small changes that seem insignificant at first glance will compound into remarkable results...",
            chapterNumber: 1,
            pageNumber: 1,
            similarity: 0.85,
            bookId: "book_1",
          },
        ],
        query,
      };
    }

    return request<{
      results: {
        text: string;
        chapterNumber: number;
        pageNumber: number;
        similarity: number;
        bookId: string;
      }[];
      query: string;
    }>("/book/search", {
      method: "POST",
      body: { query, limit },
      token,
    });
  },

  chat: async (
    token: string,
    message: string,
    history?: Array<{ role: "user" | "assistant"; content: string }>
  ) => {
    if (IS_DEV_AUTH) {
      // Mock chat response
      return {
        response:
          "Based on Atomic Habits, small changes compound over time. The key is consistency and focusing on systems rather than goals.",
        sources: [
          {
            text: "Small changes that seem insignificant...",
            chapterNumber: 1,
            pageNumber: 1,
            similarity: 0.85,
          },
        ],
      };
    }

    // Use longer timeout for chat requests (RAG takes longer)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    };

    let response: Response;
    try {
      response = await fetch(`${API_URL}/book/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify({ message, history }),
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timeoutId);
      const msg = err instanceof Error ? err.message : "Network error";
      if (msg.includes("abort")) {
        throw new Error("Request timed out. The AI is taking longer than expected. Please try again.");
      }
      throw new Error("Connection failed. Is the backend running?");
    }
    clearTimeout(timeoutId);

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new Error(response.ok ? "Invalid response" : "Server error");
    }

    if (!response.ok) {
      const errorData = data as { error?: string; details?: string };
      const errorMessage = errorData.details 
        ? `${errorData.error || "Error"}: ${errorData.details}`
        : errorData.error || "Something went wrong";
      throw new Error(errorMessage);
    }

    return data as {
      response: string;
      sources: {
        text: string;
        chapterNumber: number;
        pageNumber: number;
        similarity: number;
      }[];
    };
  },
};
