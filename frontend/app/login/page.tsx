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
          router.push("/dashboard");
        } else {
          // TA and ADMIN both go to ta-dashboard
          router.push("/ta-dashboard");
        }
      } else {
        // Login existing user - don't send role, backend will use user's actual role from database
        await login(email, password);
        // Get the actual user role from auth context after login
        const currentUser = await authService.getCurrentUser();
        const userRole = currentUser?.role || UserRole.STUDENT;
        if (userRole === UserRole.STUDENT) {
          router.push("/dashboard");
        } else {
          // TA and ADMIN both go to ta-dashboard
          router.push("/ta-dashboard");
        }
      }
    } catch (error: any) {
      const errorMessage = error.message || "An error occurred. Please try again.";
      setError(errorMessage);
      console.error(isSignUp ? "Registration failed:" : "Login failed:", {
        message: errorMessage,
        error: error,
        email: email, // Log email for debugging (not password)
      });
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
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h1 className="text-6xl font-bold mb-4 bg-gradient-to-r from-primary-start via-primary-end to-electric-blue bg-clip-text text-transparent">
              ByteBattle
            </h1>
            <p className="text-xl text-center mb-12 text-gray-200">
              Master CS concepts through interactive practice
            </p>
          </motion.div>
          <div className="flex flex-col gap-6 w-full max-w-md">
            <motion.div
              className="glass-card rounded-2xl p-6 backdrop-blur-xl border border-white/10"
              style={{
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
              }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              whileHover={{ 
                y: -8,
                boxShadow: "0 16px 48px rgba(124, 91, 255, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
                transition: { duration: 0.3 }
              }}
            >
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-primary-start/30 to-primary-end/30">
                  <XPIcon size={32} color="#7C5BFF" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-1 text-white">Earn XP & Level Up</h3>
                  <p className="text-sm text-gray-300">
                    Complete challenges and climb the leaderboard
                  </p>
                </div>
              </div>
            </motion.div>
            <motion.div
              className="glass-card rounded-2xl p-6 backdrop-blur-xl border border-white/10"
              style={{
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
              }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              whileHover={{ 
                y: -8,
                boxShadow: "0 16px 48px rgba(74, 201, 255, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
                transition: { duration: 0.3 }
              }}
            >
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-electric-blue/30 to-primary-start/30">
                  <TargetIcon size={32} color="#4AC9FF" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-1 text-white">Real-time Feedback</h3>
                  <p className="text-sm text-gray-300">
                    Get instant results with automated grading
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-start/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-electric-blue/20 rounded-full blur-3xl animate-pulse" />
      </div>

      {/* Right side - Login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-deep-navy relative overflow-hidden">
        {/* Background gradient effects */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary-start/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-primary-end/10 rounded-full blur-3xl" />
        </div>
        
        {/* Pulsing gradient circles */}
        <motion.div
          className="absolute top-1/3 left-1/4 w-[154px] h-[154px] rounded-full bg-gradient-to-br from-primary-start via-primary-end to-primary-start blur-3xl"
          style={{
            boxShadow: "0 0 200px rgba(124, 91, 255, 0.4), 0 0 300px rgba(185, 75, 255, 0.3)",
          }}
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.4, 0.7, 0.4],
            boxShadow: [
              "0 0 200px rgba(124, 91, 255, 0.4), 0 0 300px rgba(185, 75, 255, 0.3)",
              "0 0 300px rgba(124, 91, 255, 0.6), 0 0 400px rgba(185, 75, 255, 0.5)",
              "0 0 200px rgba(124, 91, 255, 0.4), 0 0 300px rgba(185, 75, 255, 0.3)",
            ],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-1/3 right-1/4 w-[200px] h-[200px] rounded-full bg-gradient-to-br from-primary-end via-electric-blue to-primary-end blur-3xl"
          style={{
            boxShadow: "0 0 250px rgba(185, 75, 255, 0.4), 0 0 350px rgba(74, 201, 255, 0.3)",
          }}
          animate={{
            scale: [1, 1.4, 1],
            opacity: [0.4, 0.8, 0.4],
            boxShadow: [
              "0 0 250px rgba(185, 75, 255, 0.4), 0 0 350px rgba(74, 201, 255, 0.3)",
              "0 0 350px rgba(185, 75, 255, 0.6), 0 0 450px rgba(74, 201, 255, 0.5)",
              "0 0 250px rgba(185, 75, 255, 0.4), 0 0 350px rgba(74, 201, 255, 0.3)",
            ],
          }}
          transition={{
            duration: 5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 0.5,
          }}
        />
        
        <motion.div
          className="w-full max-w-md relative z-10"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div
            className="glass-card rounded-2xl p-8 md:p-10 backdrop-blur-xl border border-white/10"
            style={{
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
            }}
            whileHover={{ 
              boxShadow: "0 16px 48px rgba(124, 91, 255, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
              transition: { duration: 0.3 }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-2 text-center bg-gradient-to-r from-primary-start via-primary-end to-electric-blue bg-clip-text text-transparent">
                {isSignUp ? "Create Account" : "Welcome Back"}
              </h2>
              <p className="text-center text-gray-400 text-sm mb-6">
                {isSignUp ? "Start your learning journey today" : "Sign in to continue learning"}
              </p>
            </motion.div>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-4 rounded-xl bg-red-500/20 border border-red-500/50 text-red-200 text-sm backdrop-blur-sm"
              >
                {error}
              </motion.div>
            )}
            <form onSubmit={handleSubmit} className="space-y-5">
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-primary-start focus:ring-2 focus:ring-primary-start/20 transition-all backdrop-blur-sm"
                    placeholder="Enter your name"
                    required
                  />
                </motion.div>
              )}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: isSignUp ? 0.4 : 0.3 }}
              >
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-primary-start focus:ring-2 focus:ring-primary-start/20 transition-all backdrop-blur-sm"
                  placeholder="Enter your email"
                  required
                />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: isSignUp ? 0.5 : 0.4 }}
              >
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-primary-start focus:ring-2 focus:ring-primary-start/20 transition-all backdrop-blur-sm"
                  placeholder="Enter your password"
                  required
                  minLength={isSignUp ? 6 : undefined}
                />
                {isSignUp && (
                  <p className="mt-2 text-xs text-gray-400 flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-primary-start"></span>
                    Password must be at least 6 characters
                  </p>
                )}
              </motion.div>
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="space-y-2"
                >
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Role <span className="text-primary-start">*</span>
                  </label>
                  <div className="relative group">
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-4 py-3 pr-12 rounded-xl bg-gradient-to-br from-white/10 to-white/5 border-2 border-white/20 text-white font-medium focus:outline-none focus:border-primary-start focus:ring-2 focus:ring-primary-start/30 transition-all duration-200 appearance-none cursor-pointer hover:from-white/15 hover:to-white/10 hover:border-primary-start/40 backdrop-blur-sm"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E%3Cpath fill='%237C5BFF' d='M10 14l-6-6h12z'/%3E%3C/svg%3E")`,
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 0.875rem center',
                        backgroundSize: '1.25rem'
                      }}
                    >
                      <option value={UserRole.STUDENT} className="bg-deep-navy text-white py-2">Student</option>
                      <option value={UserRole.TA} className="bg-deep-navy text-white py-2">TA (Teaching Assistant)</option>
                      <option value={UserRole.ADMIN} className="bg-deep-navy text-white py-2">Admin</option>
                    </select>
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary-start/0 to-primary-start/0 group-hover:from-primary-start/10 group-hover:to-primary-start/5 pointer-events-none transition-all duration-200" />
                  </div>
                  <p className="mt-2 text-xs text-gray-400 flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-primary-start"></span>
                    Select your role in the platform
                  </p>
                </motion.div>
              )}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: isSignUp ? 0.7 : 0.5 }}
              >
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
              </motion.div>
            </form>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-6 text-center"
            >
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError(null);
                  setName("");
                  setEmail("");
                  setPassword("");
                }}
                className="text-sm text-primary-start hover:text-primary-end transition-colors font-medium"
              >
                {isSignUp
                  ? "Already have an account? Sign in"
                  : "Don't have an account? Sign up"}
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

