"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { courseService } from "@/services/course.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { UsersIcon, ChartIcon } from "@/components/icons";
import { motion } from "framer-motion";
import Link from "next/link";
import { UserRole } from "@/types";

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCourses();
  }, [user]);

  const loadCourses = async () => {
    if (!user) return;
    setLoading(true);
    try {
      let data;
      if (user.role === UserRole.ADMIN) {
        data = await courseService.getAllCourses();
      } else if (user.role === UserRole.TA) {
        data = await courseService.getCoursesByTA(user.id);
      } else {
        data = await courseService.getCoursesByStudent(user.id);
      }
      setCourses(data);
    } catch (error) {
      console.error("Failed to load courses:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCourse = async (courseId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!user || user.role !== UserRole.ADMIN) return;
    if (!confirm("Are you sure you want to delete this course? This action cannot be undone and will delete all associated sheets and sessions.")) {
      return;
    }
    try {
      await courseService.deleteCourse(courseId);
      loadCourses(); // Reload courses after deletion
    } catch (error: any) {
      alert(error.message || "Failed to delete course. Please try again.");
      console.error("Failed to delete course:", error);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-deep-navy p-4 md:p-6 lg:p-8 relative overflow-hidden">
        {/* Background gradient effects */}
        <div className="fixed inset-0 -z-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-start/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary-end/10 rounded-full blur-3xl" />
        </div>
        
        <div className="max-w-7xl mx-auto space-y-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
          >
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-2 bg-gradient-to-r from-primary-start to-primary-end bg-clip-text text-transparent">
                Courses
              </h1>
              <p className="text-gray-400 text-lg">Browse and manage your courses</p>
            </div>
            {user?.role === UserRole.ADMIN && (
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link href="/courses/create">
                  <GradientButton className="flex items-center gap-2">
                    <span>Create Course</span>
                  </GradientButton>
                </Link>
              </motion.div>
            )}
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {courses.map((course, idx) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="relative group"
              >
                <motion.div
                  className="glass-card rounded-2xl p-6 backdrop-blur-xl border border-white/10 h-full"
                  style={{
                    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset",
                  }}
                  whileHover={{ 
                    y: -8,
                    boxShadow: "0 16px 48px rgba(124, 91, 255, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
                    transition: { duration: 0.3 }
                  }}
                >
                  <Link href={`/courses/${course.id}`} className="block">
                    <div className="mb-4">
                      <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-primary-start transition-colors">
                        {course.name}
                      </h3>
                      <p className="text-sm text-gray-400">{course.code}</p>
                    </div>
                    {course.description && (
                      <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                        {course.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-sm text-gray-400 pt-4 border-t border-white/10 mb-3">
                      <span className="flex items-center gap-1.5">
                        <UsersIcon size={16} color="currentColor" />
                        {course.studentCount || 0} students
                      </span>
                      <span className="flex items-center gap-1.5">
                        <ChartIcon size={16} color="currentColor" />
                        {course.activeSessionsCount || 0} active
                      </span>
                    </div>
                    <div className="pt-3 border-t border-white/10">
                      <span className="text-xs text-gray-400">
                        {course.todayActivity || 0} activities today
                      </span>
                    </div>
                  </Link>
                </motion.div>
                {user?.role === UserRole.ADMIN && (
                  <motion.button
                    onClick={(e) => handleDeleteCourse(course.id, e)}
                    className="absolute top-4 right-4 p-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 opacity-0 group-hover:opacity-100 transition-all z-10"
                    title="Delete course"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      <line x1="10" y1="11" x2="10" y2="17" />
                      <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                  </motion.button>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

