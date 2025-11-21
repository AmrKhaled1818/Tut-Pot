"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { usePathname, useRouter } from "next/navigation";
import { UserRole } from "@/types";
import { GradientButton } from "@/components/ui/GradientButton";
import { Bell, Home, BookOpen, Trophy, User } from "lucide-react";

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  if (!isAuthenticated || !user) return null;

  const isStudent = user.role === UserRole.STUDENT;
  const isTA = user.role === UserRole.TA;

  const navItems = [
    { href: isStudent ? "/student-dashboard" : "/ta-dashboard", label: "Dashboard", icon: Home },
    { href: "/courses", label: "Courses", icon: BookOpen },
    ...(isTA
      ? [
          { href: "/analytics", label: "Analytics", icon: BookOpen },
        ]
      : []),
    { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/" className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              ByteBattle
            </Link>
            <div className="hidden md:flex items-center gap-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                      isActive
                        ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                        : "text-gray-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="relative p-2 text-gray-400 hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-0 right-0 w-2 h-2 bg-fail-red rounded-full" />
            </button>
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <div className="text-sm font-medium text-white">{user.name}</div>
                <div className="text-xs text-gray-400">{user.role}</div>
              </div>
              <Link
                href="/profile"
                className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center font-bold text-white"
              >
                {user.name.charAt(0)}
              </Link>
              <GradientButton onClick={logout} size="sm" variant="secondary">
                Logout
              </GradientButton>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

