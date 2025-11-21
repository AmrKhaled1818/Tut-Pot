"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { courseService } from "@/services/course.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";
import Link from "next/link";

export default function SelectCourseForSheetPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadCourses();
    }
  }, [user]);

  const loadCourses = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await courseService.getAllCourses();
      setCourses(data);
    } catch (error) {
      console.error("Failed to load courses:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCourse = (courseId: string) => {
    router.push(`/sheets/new?courseId=${courseId}`);
  };

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl font-bold text-white mb-2">
              Select Course for New Sheet
            </h1>
            <p className="text-gray-400">
              Choose a course to create a new question sheet
            </p>
          </motion.div>

          {courses.length === 0 ? (
            <GlassCard className="p-8">
              <p className="text-gray-400 text-center py-8">
                No courses available. Please create a course first.
              </p>
              <div className="text-center">
                <Link href="/courses/create">
                  <GradientButton>Create Course</GradientButton>
                </Link>
              </div>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course, idx) => (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <GlassCard hover className="h-full cursor-pointer" onClick={() => handleSelectCourse(course.id)}>
                    <h3 className="text-xl font-bold text-white mb-2">
                      {course.name}
                    </h3>
                    <p className="text-sm text-gray-400 mb-4">{course.code}</p>
                    {course.description && (
                      <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                        {course.description}
                      </p>
                    )}
                    <GradientButton className="w-full mt-4">
                      Create Sheet for This Course
                    </GradientButton>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

