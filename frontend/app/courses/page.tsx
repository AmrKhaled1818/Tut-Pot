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
              >
                <Link href={`/courses/${course.id}`}>
                  <GlassCard hover className="h-full">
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
                  </GlassCard>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

