"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Bell, Moon, Globe, Shield, Trash2, Clock, Save, Loader2 } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Button from "@/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import { preferencesApi } from "@/lib/api";

const GOAL_OPTIONS = ["general", "fitness", "health", "learning", "mindfulness", "productivity"];

export default function SettingsPage() {
  const { logout, token } = useAuth();
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState("en");

  const [schedulePrefs, setSchedulePrefs] = useState<{
    wakeTime: string;
    sleepTime: string;
    freeTimeSlots: { start: string; end: string; label?: string }[];
    goals: string[];
    preferredHabitDuration: number;
  } | null>(null);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState("");

  const loadSchedulePrefs = useCallback(async () => {
    if (!token) return;
    try {
      const data = await preferencesApi.getSchedule(token);
      setSchedulePrefs(data);
    } catch {
      setSchedulePrefs({
        wakeTime: "07:00",
        sleepTime: "23:00",
        freeTimeSlots: [
          { start: "07:00", end: "08:00", label: "Morning" },
          { start: "12:00", end: "13:00", label: "Lunch break" },
          { start: "18:00", end: "22:00", label: "Evening" },
        ],
        goals: ["general"],
        preferredHabitDuration: 15,
      });
    }
  }, [token]);

  useEffect(() => {
    loadSchedulePrefs();
  }, [loadSchedulePrefs]);

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !schedulePrefs) return;
    setScheduleSaving(true);
    setScheduleMessage("");
    try {
      await preferencesApi.updateSchedule(token, schedulePrefs);
      setScheduleMessage("Schedule preferences saved! AI will use these for your personalized schedule.");
    } catch {
      setScheduleMessage("Failed to save. Please try again.");
    } finally {
      setScheduleSaving(false);
    }
  };

  const addTimeSlot = () => {
    setSchedulePrefs((p) =>
      p
        ? {
            ...p,
            freeTimeSlots: [
              ...p.freeTimeSlots,
              { start: "09:00", end: "10:00", label: "New slot" },
            ],
          }
        : null
    );
  };

  const updateTimeSlot = (idx: number, field: string, value: string | number) => {
    setSchedulePrefs((p) => {
      if (!p) return p;
      const slots = [...p.freeTimeSlots];
      slots[idx] = { ...slots[idx], [field]: value };
      return { ...p, freeTimeSlots: slots };
    });
  };

  const removeTimeSlot = (idx: number) => {
    setSchedulePrefs((p) =>
      p && p.freeTimeSlots.length > 1
        ? {
            ...p,
            freeTimeSlots: p.freeTimeSlots.filter((_, i) => i !== idx),
          }
        : p
    );
  };

  const toggleGoal = (goal: string) => {
    setSchedulePrefs((p) => {
      if (!p) return p;
      const has = p.goals.includes(goal);
      return {
        ...p,
        goals: has ? p.goals.filter((g) => g !== goal) : [...p.goals, goal],
      };
    });
  };

  const handleDeleteAccount = () => {
    if (confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      logout();
      window.location.href = "/";
    }
  };

  const Toggle = ({ enabled, onChange }: { enabled: boolean; onChange: () => void }) => (
    <button
      onClick={onChange}
      className={`w-11 h-6 rounded-full transition-colors relative ${
        enabled ? "bg-gold-500" : "bg-cream-300"
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform absolute top-0.5 ${
          enabled ? "translate-x-5.5 left-0.5" : "left-0.5"
        }`}
        style={{ transform: enabled ? "translateX(22px)" : "translateX(0)" }}
      />
    </button>
  );

  const settingSections = [
    ...(schedulePrefs
      ? [
          {
            icon: Clock,
            title: "AI Schedule Preferences",
            description: "Free time slots and goals for personalized habit scheduling",
            content: (
              <form onSubmit={handleSaveSchedule} className="space-y-4">
                {scheduleMessage && (
                  <div
                    className={`p-3 rounded-xl text-sm ${
                      scheduleMessage.includes("saved")
                        ? "bg-green-50 text-green-600 border border-green-200"
                        : "bg-red-50 text-red-600 border border-red-200"
                    }`}
                  >
                    {scheduleMessage}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-warm-700 mb-1">Wake time</label>
                    <input
                      type="time"
                      value={schedulePrefs.wakeTime}
                      onChange={(e) =>
                        setSchedulePrefs((p) =>
                          p ? { ...p, wakeTime: e.target.value } : p
                        )
                      }
                      className="w-full px-4 py-2 bg-cream-50 border border-cream-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-warm-700 mb-1">Sleep time</label>
                    <input
                      type="time"
                      value={schedulePrefs.sleepTime}
                      onChange={(e) =>
                        setSchedulePrefs((p) =>
                          p ? { ...p, sleepTime: e.target.value } : p
                        )
                      }
                      className="w-full px-4 py-2 bg-cream-50 border border-cream-200 rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-warm-700 mb-2">
                    Free time slots (when you can do habits)
                  </label>
                  <div className="space-y-3">
                    {schedulePrefs.freeTimeSlots.map((slot, idx) => (
                      <div key={idx} className="flex items-center gap-2 flex-wrap">
                        <input
                          type="time"
                          value={slot.start}
                          onChange={(e) => updateTimeSlot(idx, "start", e.target.value)}
                          className="px-3 py-2 bg-cream-50 border border-cream-200 rounded-lg text-sm"
                        />
                        <span className="text-warm-400">–</span>
                        <input
                          type="time"
                          value={slot.end}
                          onChange={(e) => updateTimeSlot(idx, "end", e.target.value)}
                          className="px-3 py-2 bg-cream-50 border border-cream-200 rounded-lg text-sm"
                        />
                        <input
                          type="text"
                          value={slot.label || ""}
                          onChange={(e) => updateTimeSlot(idx, "label", e.target.value)}
                          placeholder="Label (e.g. Morning)"
                          className="flex-1 min-w-[100px] px-3 py-2 bg-cream-50 border border-cream-200 rounded-lg text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeTimeSlot(idx)}
                          className="text-red-500 hover:text-red-600 text-sm"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addTimeSlot}
                      className="text-gold-600 hover:text-gold-700 text-sm font-medium"
                    >
                      + Add time slot
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-warm-700 mb-2">Goals (for AI prioritization)</label>
                  <div className="flex flex-wrap gap-2">
                    {GOAL_OPTIONS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGoal(g)}
                        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                          schedulePrefs.goals.includes(g)
                            ? "bg-gold-500 text-white"
                            : "bg-cream-100 text-warm-600 hover:bg-cream-200"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-warm-700 mb-1">
                    Preferred duration per habit (minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={schedulePrefs.preferredHabitDuration}
                    onChange={(e) =>
                      setSchedulePrefs((p) =>
                        p
                          ? {
                              ...p,
                              preferredHabitDuration: parseInt(e.target.value, 10) || 15,
                            }
                          : p
                      )
                    }
                    className="w-24 px-4 py-2 bg-cream-50 border border-cream-200 rounded-xl"
                  />
                </div>
                <Button type="submit" variant="gold" isLoading={scheduleSaving}>
                  {scheduleSaving ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Save preferences
                </Button>
              </form>
            ),
          },
        ]
      : []),
    {
      icon: Bell,
      title: "Notifications",
      description: "Manage your notification preferences",
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-warm-900 font-medium text-sm">Push Notifications</p>
              <p className="text-xs text-warm-400">Receive reminders for your habits</p>
            </div>
            <Toggle enabled={notifications} onChange={() => setNotifications(!notifications)} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-warm-900 font-medium text-sm">Email Notifications</p>
              <p className="text-xs text-warm-400">Weekly progress reports</p>
            </div>
            <Toggle enabled={false} onChange={() => {}} />
          </div>
        </div>
      ),
    },
    {
      icon: Moon,
      title: "Appearance",
      description: "Customize the look and feel",
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-warm-900 font-medium text-sm">Dark Mode</p>
              <p className="text-xs text-warm-400">Use dark theme (coming soon)</p>
            </div>
            <Toggle enabled={darkMode} onChange={() => setDarkMode(!darkMode)} />
          </div>
        </div>
      ),
    },
    {
      icon: Globe,
      title: "Language",
      description: "Select your preferred language",
      content: (
        <div>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full px-4 py-3 bg-cream-50 border border-cream-200 rounded-xl text-warm-700 focus:outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20"
          >
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
            <option value="de">Deutsch</option>
            <option value="ru">Русский</option>
          </select>
        </div>
      ),
    },
    {
      icon: Shield,
      title: "Privacy",
      description: "Manage your privacy settings",
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-warm-900 font-medium text-sm">Profile Visibility</p>
              <p className="text-xs text-warm-400">Allow others to see your profile</p>
            </div>
            <Toggle enabled={false} onChange={() => {}} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-warm-900 font-medium text-sm">Activity Status</p>
              <p className="text-xs text-warm-400">Show when you&apos;re online</p>
            </div>
            <Toggle enabled={true} onChange={() => {}} />
          </div>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in max-w-2xl">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-display font-bold text-warm-900 mb-1">
            Settings
          </h1>
          <p className="text-warm-500">
            Manage your account settings and preferences
          </p>
        </div>

        {/* Settings sections */}
        <div className="space-y-4">
          {settingSections.map((section) => {
            const Icon = section.icon;
            return (
              <div key={section.title} className="bg-white rounded-3xl p-5 shadow-card border border-cream-200">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gold-100 rounded-xl flex items-center justify-center">
                    <Icon className="w-5 h-5 text-gold-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-warm-900">{section.title}</h3>
                    <p className="text-xs text-warm-400">{section.description}</p>
                  </div>
                </div>
                {section.content}
              </div>
            );
          })}

          {/* Danger zone */}
          <div className="bg-white rounded-3xl p-5 shadow-card border border-red-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                <Trash2 className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h3 className="font-semibold text-red-600">Danger Zone</h3>
                <p className="text-xs text-warm-400">Irreversible account actions</p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-warm-900 font-medium text-sm">Delete Account</p>
                <p className="text-xs text-warm-400">
                  Permanently delete your account and all data
                </p>
              </div>
              <Button variant="outline" className="border-red-300 text-red-500 hover:bg-red-50" onClick={handleDeleteAccount}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
