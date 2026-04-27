export interface User {
  id: string;
  name: string;
  email: string;
  level: number;
  xp: number;
  habits?: Habit[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Habit {
  _id: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  xpReward: number;
  category: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiError {
  error: string;
}

