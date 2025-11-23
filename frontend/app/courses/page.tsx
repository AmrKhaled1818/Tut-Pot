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
      if (user.role === UserRole.ADMIN || user.role === UserRole.TA) {
        data = await courseService.getAllCourses();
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
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Courses</h1>
              <p className="text-gray-400">Browse and manage your courses</p>
            </div>
            {user?.role === UserRole.ADMIN && (
              <Link href="/courses/create">
                <GradientButton>Create Course</GradientButton>
              </Link>
            )}
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course, idx) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
                className="relative group"
              >
                <GlassCard hover className="h-full">
                  <Link href={`/courses/${course.id}`} className="block">
                    <h3 className="text-2xl font-bold text-white mb-2">
                      {course.name}
                    </h3>
                    <p className="text-sm text-gray-400 mb-4">{course.code}</p>
                    {course.description && (
                      <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                        {course.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-sm text-gray-400 pt-4 border-t border-white/10">
                      <span className="flex items-center gap-1">
                        <UsersIcon size={16} color="currentColor" />
                        {course.studentCount} students
                      </span>
                      <span className="flex items-center gap-1">
                        <ChartIcon size={16} color="currentColor" />
                        {course.activeSessionsCount} active
                      </span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <span className="text-xs text-gray-400">
                        {course.todayActivity} activities today
                      </span>
                    </div>
                  </Link>
                </GlassCard>
                {user?.role === UserRole.ADMIN && (
                  <button
                    onClick={(e) => handleDeleteCourse(course.id, e)}
                    className="absolute top-2 right-2 p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    title="Delete course"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      <line x1="10" y1="11" x2="10" y2="17" />
                      <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

