"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { usePathname, useRouter } from "next/navigation";
import { UserRole } from "@/types";
import { GradientButton } from "@/components/ui/GradientButton";
import { Bell, Home, BookOpen, Trophy, User, Users } from "lucide-react";
import { motion } from "framer-motion";

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  if (!isAuthenticated || !user) return null;

  const isStudent = user.role === UserRole.STUDENT;
  const isTA = user.role === UserRole.TA;
  const isAdmin = user.role === UserRole.ADMIN;

  const navItems = [
    { href: isStudent ? "/dashboard" : "/ta-dashboard", label: "Dashboard", icon: Home },
    { href: "/courses", label: "Courses", icon: BookOpen },
    ...(isAdmin
      ? [
          { href: "/admin/enrollments", label: "Assign TAs", icon: Users },
        ]
      : []),
    ...(isTA
      ? [
          { href: "/analytics", label: "Analytics", icon: BookOpen },
        ]
      : []),
    { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  ];

  return (
    <nav className="fixed top-4 left-4 right-4 z-50 backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl shadow-lg max-w-7xl mx-auto">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link 
              href="/" 
              className="text-2xl font-bold bg-gradient-to-r from-primary-start via-primary-end to-electric-blue bg-clip-text text-transparent hover:scale-105 transition-transform"
            >
              ByteBattle
            </Link>
            <div className="hidden md:flex items-center gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 relative group ${
                      isActive
                        ? "bg-gradient-to-r from-primary-start/20 to-primary-end/20 text-white border border-primary-start/30 shadow-lg shadow-primary-start/10"
                        : "text-gray-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon className={`w-4 h-4 transition-transform ${isActive ? "scale-110" : "group-hover:scale-110"}`} />
                    <span className="font-medium">{item.label}</span>
                    {isActive && (
                      <motion.div
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary-start to-primary-end"
                        layoutId="navbar-indicator"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <motion.button 
              className="relative p-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-fail-red rounded-full animate-pulse" />
            </motion.button>
            <div className="flex items-center gap-3 pl-3 border-l border-white/10">
              <div className="hidden sm:block text-right">
                <div className="text-sm font-medium text-white">{user.name}</div>
                <div className="text-xs text-gray-400 capitalize">{user.role.toLowerCase()}</div>
              </div>
              <Link
                href="/profile"
                className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-start to-primary-end flex items-center justify-center font-bold text-white shadow-lg shadow-primary-start/30 hover:scale-110 transition-transform"
              >
                {user.name.charAt(0).toUpperCase()}
              </Link>
              <GradientButton 
                onClick={logout} 
                size="sm" 
                variant="secondary"
                className="hidden sm:block"
              >
                Logout
              </GradientButton>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

