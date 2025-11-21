"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { UserRole } from "@/types";
import { GradientButton } from "@/components/ui/GradientButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { XPIcon, TargetIcon } from "@/components/icons";
import { motion } from "framer-motion";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password, role);
      router.push(
        role === UserRole.STUDENT ? "/student-dashboard" : "/ta-dashboard"
      );
    } catch (error) {
      console.error("Login failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Neon banner */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-cyber">
        <div className="absolute inset-0 bg-deep-navy/80" />
        <motion.div
          className="relative z-10 flex flex-col items-center justify-center p-12 text-white"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-purple-200">
            ByteBattle
          </h1>
          <p className="text-xl text-center mb-8 text-gray-200">
            Master CS concepts through interactive practice
          </p>
          <div className="flex flex-col gap-4 w-full max-w-md">
            <motion.div
              className="glass-card rounded-lg p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <XPIcon size={32} color="#7C5BFF" />
              <h3 className="text-lg font-semibold mb-1">Earn XP & Level Up</h3>
              <p className="text-sm text-gray-300">
                Complete challenges and climb the leaderboard
              </p>
            </motion.div>
            <motion.div
              className="glass-card rounded-lg p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <TargetIcon size={32} color="#4AC9FF" />
              <h3 className="text-lg font-semibold mb-1">Real-time Feedback</h3>
              <p className="text-sm text-gray-300">
                Get instant results with automated grading
              </p>
            </motion.div>
          </div>
        </motion.div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500 rounded-full blur-3xl opacity-20 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500 rounded-full blur-3xl opacity-20 animate-pulse" />
      </div>

      {/* Right side - Login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-deep-navy">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <GlassCard className="p-8">
            <h2 className="text-3xl font-bold text-white mb-6 text-center">
              Welcome Back
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  placeholder="Enter your email"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  placeholder="Enter your password"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                >
                  <option value={UserRole.STUDENT}>Student</option>
                  <option value={UserRole.TA}>TA</option>
                  <option value={UserRole.ADMIN}>Admin</option>
                </select>
              </div>
              <GradientButton
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? "Logging in..." : "Sign In"}
              </GradientButton>
            </form>
            <div className="mt-6 text-center text-sm text-gray-400">
              Demo: Use any email/password and select your role
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}

