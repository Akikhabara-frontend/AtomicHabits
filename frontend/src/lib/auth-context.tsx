"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { userApi } from "./api";
import { getMockCurrentUser, saveMockCurrentUser, getUserHabitsWithData } from "./mock-data";

const IS_DEV_AUTH = process.env.NEXT_PUBLIC_AUTH === "dev";

interface Habit {
  _id: string;
  title: string;
  description: string;
  difficulty: string;
  xpReward: number;
  category: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  level: number;
  xp: number;
  habits?: Habit[];
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isDevMode: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (user: User) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load auth state from localStorage on mount
  useEffect(() => {
    if (IS_DEV_AUTH) {
      // Dev mode: load from mock storage
      const mockUser = getMockCurrentUser();
      const storedToken = localStorage.getItem("token");

      if (mockUser && storedToken) {
        setToken(storedToken);
        setUser({
          id: mockUser.id,
          name: mockUser.name,
          email: mockUser.email,
          level: mockUser.level,
          xp: mockUser.xp,
          habits: getUserHabitsWithData(mockUser),
        });
      }
    } else {
      // Prod mode: load from regular storage
      const storedToken = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    }

    setIsLoading(false);
  }, []);

  const login = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem("token", newToken);
    
    if (!IS_DEV_AUTH) {
      localStorage.setItem("user", JSON.stringify(newUser));
    }
    
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    
    if (IS_DEV_AUTH) {
      saveMockCurrentUser(null);
    }
    
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((updatedUser: User) => {
    if (!IS_DEV_AUTH) {
      localStorage.setItem("user", JSON.stringify(updatedUser));
    }
    setUser(updatedUser);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;

    try {
      const response = await userApi.getProfile(token);
      const refreshedUser: User = {
        id: response.user.id,
        name: response.user.name,
        email: response.user.email,
        level: response.user.level,
        xp: response.user.xp,
        habits: response.user.habits,
      };
      updateUser(refreshedUser);
    } catch (error) {
      console.error("Failed to refresh user:", error);
      // If token is invalid, logout
      if ((error as Error).message.includes("token") || (error as Error).message.includes("authenticated")) {
        logout();
      }
    }
  }, [token, updateUser, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isDevMode: IS_DEV_AUTH,
        login,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
