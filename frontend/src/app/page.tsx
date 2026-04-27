"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Target, Zap, TrendingUp, ArrowRight, BookOpen, Trophy, BarChart3 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import Button from "@/components/ui/Button";

export default function HomePage() {
  const { token, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && token) {
      router.push("/dashboard");
    }
  }, [isLoading, token, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream-200 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const features = [
    {
      icon: Target,
      title: "Track Daily Habits",
      description: "Set and track your daily habits with beautiful visualizations and reminders",
    },
    {
      icon: Zap,
      title: "Earn XP & Level Up",
      description: "Complete habits to earn experience points and level up your profile",
    },
    {
      icon: TrendingUp,
      title: "Build Streaks",
      description: "Stay consistent and build powerful streaks that compound over time",
    },
    {
      icon: BookOpen,
      title: "Ask the Book",
      description: "Get AI-powered insights from Atomic Habits by James Clear",
    },
    {
      icon: BarChart3,
      title: "Analytics",
      description: "Deep dive into your progress with detailed analytics and reports",
    },
    {
      icon: Trophy,
      title: "Leaderboard",
      description: "Compete with friends and climb the global leaderboard",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-200 via-cream-100 to-cream-200">
      {/* Header */}
      <header className="px-6 py-4">
        <nav className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-gold-400 to-gold-500 rounded-xl flex items-center justify-center shadow-warm">
              <svg viewBox="0 0 24 24" className="w-6 h-6 text-white" fill="currentColor">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeWidth="2" stroke="currentColor" fill="none"/>
              </svg>
            </div>
            <div>
              <span className="font-display font-bold text-warm-900 text-lg">
                Atomic Habits
              </span>
              <p className="text-[10px] text-warm-500">Daily Habits, 1% Better Every Day</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button variant="gold">Get Started</Button>
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <main>
        <section className="max-w-6xl mx-auto px-6 py-20 text-center">
          <div className="animate-fade-in">
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-gold-100 border border-gold-200 rounded-full text-gold-700 text-sm mb-6">
              <Zap className="w-4 h-4" />
              Inspired by James Clear&apos;s Atomic Habits
            </span>

            <h1 className="text-5xl md:text-6xl font-display font-bold text-warm-900 mb-6 leading-tight">
              Build Better Habits,
              <br />
              <span className="text-gold-600">1% Every Day</span>
            </h1>

            <p className="text-xl text-warm-600 max-w-2xl mx-auto mb-10">
              Transform your daily routines into an engaging journey. Track habits, earn XP,
              and watch yourself become 37x better in just one year.
            </p>

            <div className="flex items-center justify-center gap-4">
              <Link href="/register">
                <Button size="lg" variant="gold" className="gap-2">
                  Start Your Journey
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg">
                  I Have an Account
                </Button>
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-3 gap-8 max-w-2xl mx-auto">
            {[
              { value: "1%", label: "Daily Improvement" },
              { value: "37x", label: "Better in 1 Year" },
              { value: "∞", label: "Potential" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-4xl font-display font-bold text-gold-600 mb-1">
                  {stat.value}
                </p>
                <p className="text-warm-500 text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="max-w-6xl mx-auto px-6 py-16">
          <h2 className="text-3xl font-display font-bold text-warm-900 text-center mb-12">
            Everything you need to build lasting habits
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="p-6 bg-white border border-cream-200 rounded-3xl shadow-card hover:shadow-warm-lg hover:border-gold-300 transition-all duration-300 animate-slide-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="w-12 h-12 bg-gold-100 rounded-2xl flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-gold-600" />
                  </div>
                  <h3 className="text-lg font-display font-semibold text-warm-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-warm-500 text-sm">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-6xl mx-auto px-6 py-16">
          <div className="bg-gradient-to-br from-gold-500 to-gold-600 rounded-3xl p-12 text-center text-white shadow-warm-xl">
            <h2 className="text-3xl font-display font-bold mb-4">
              Ready to transform your habits?
            </h2>
            <p className="text-gold-100 mb-8 max-w-lg mx-auto">
              Join thousands of people who are building better habits and becoming the best version of themselves.
            </p>
            <Link href="/register">
              <Button
                size="lg"
                className="bg-white text-gold-600 hover:bg-cream-100"
              >
                Get Started Free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-cream-300 px-6 py-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-warm-500 text-sm">
          <p>© 2026 Atomic Habits Tracker. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="#" className="hover:text-warm-700 transition-colors">
              Privacy
            </Link>
            <Link href="#" className="hover:text-warm-700 transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
