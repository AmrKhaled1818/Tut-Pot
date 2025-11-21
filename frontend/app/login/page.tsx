"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { UserRole } from "@/types";
import { GradientButton } from "@/components/ui/GradientButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { XPIcon, TargetIcon } from "@/components/icons";
import { motion } from "framer-motion";
import { authService } from "@/services/auth.service";

export default function LoginPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isSignUp) {
        // Register new user
        const response = await authService.register({
          email,
          password,
          name,
          role,
        });
        // After successful registration, log them in
        await login(email, password, role);
        if (role === UserRole.STUDENT) {
          router.push("/student-dashboard");
        } else {
          // TA and ADMIN both go to ta-dashboard
          router.push("/ta-dashboard");
        }
      } else {
        // Login existing user
        await login(email, password, role);
        if (role === UserRole.STUDENT) {
          router.push("/student-dashboard");
        } else {
          // TA and ADMIN both go to ta-dashboard
          router.push("/ta-dashboard");
        }
      }
    } catch (error: any) {
      setError(error.message || "An error occurred. Please try again.");
      console.error(isSignUp ? "Registration failed:" : "Login failed:", error);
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
              {isSignUp ? "Create Account" : "Welcome Back"}
            </h2>
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-200 text-sm">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-6">
              {isSignUp && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                    placeholder="Enter your name"
                    required
                  />
                </div>
              )}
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
                  minLength={isSignUp ? 6 : undefined}
                />
                {isSignUp && (
                  <p className="mt-1 text-xs text-gray-400">
                    Password must be at least 6 characters
                  </p>
                )}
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
                {loading
                  ? isSignUp
                    ? "Creating account..."
                    : "Logging in..."
                  : isSignUp
                  ? "Sign Up"
                  : "Sign In"}
              </GradientButton>
            </form>
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError(null);
                  setName("");
                  setEmail("");
                  setPassword("");
                }}
                className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
              >
                {isSignUp
                  ? "Already have an account? Sign in"
                  : "Don't have an account? Sign up"}
              </button>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}

