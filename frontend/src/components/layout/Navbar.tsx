"use client";

import React from "react";
import { Search, Code } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function Navbar() {
  const { user, isDevMode } = useAuth();

  return (
    <header className="h-14 bg-cream-100/60 backdrop-blur-md border-b border-cream-200 px-6 flex items-center justify-between sticky top-0 z-40">
      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-400" />
          <input
            type="text"
            placeholder="Search..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-cream-300 rounded-xl text-warm-700 placeholder-warm-400 text-sm focus:outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20 transition-all"
          />
        </div>

        {/* Dev Mode Badge */}
        {isDevMode && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-purple-100 border border-purple-200 rounded-lg">
            <Code className="w-3.5 h-3.5 text-purple-600" />
            <span className="text-xs font-medium text-purple-700">Dev Mode</span>
          </div>
        )}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        {/* XP Badge */}
        {user && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-gold-100 to-cream-100 border border-gold-200 rounded-xl">
            <div className="w-5 h-5 bg-gold-500 rounded-full flex items-center justify-center">
              <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </div>
            <span className="text-sm font-semibold text-gold-700">+75 XP: {user.xp}</span>
            <span className="text-warm-400">›</span>
          </div>
        )}

        {/* User Avatar */}
        {user && (
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cream-300 to-cream-400 flex items-center justify-center overflow-hidden border-2 border-white shadow-warm cursor-pointer hover:border-gold-400 transition-colors">
            <span className="text-warm-700 font-semibold text-sm">
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
