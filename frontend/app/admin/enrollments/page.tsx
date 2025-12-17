"use client";

import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole } from "@/types";
import { courseService } from "@/services/course.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";
import Link from "next/link";
import { Users, BookOpen, ArrowRight, Search } from "lucide-react";

export default function AdminEnrollmentsPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadCourses();
    }
  }, [user]);

  const loadCourses = async () => {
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

  const filteredCourses = courses.filter(
    (course) =>
      course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
        <div className="min-h-screen bg-deep-navy flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
      <div className="min-h-screen bg-deep-navy p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col sm:flex-row items-start sm:items-center gap-4"
          >
            <div className="p-3 rounded-xl bg-gradient-to-br from-primary-start/20 to-primary-end/20">
              <Users className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2">
                Assign TAs to Courses
              </h1>
              <p className="text-sm sm:text-base text-gray-400">
                Manage teaching assistant assignments for all courses
              </p>
            </div>
          </motion.div>

          {/* Search Bar */}
          <GlassCard className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search courses by name or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
              />
            </div>
          </GlassCard>

          {/* Courses List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {filteredCourses.length > 0 ? (
              filteredCourses.map((course, idx) => (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <GlassCard className="p-4 md:p-6 hover:bg-white/10 transition-all h-full flex flex-col">
                    <div className="flex items-start gap-3 md:gap-4 mb-3 md:mb-4">
                      <div className="p-2 md:p-3 rounded-xl bg-gradient-to-br from-primary-start/20 to-primary-end/20 flex-shrink-0">
                        <BookOpen className="w-5 h-5 md:w-6 md:h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg md:text-xl font-bold text-white mb-1 truncate">
                          {course.name}
                        </h3>
                        <p className="text-xs md:text-sm text-gray-400">{course.code}</p>
                      </div>
                    </div>

                    {course.description && (
                      <p className="text-xs md:text-sm text-gray-300 mb-3 md:mb-4 line-clamp-2">
                        {course.description}
                      </p>
                    )}

                    <div className="flex items-center gap-4 md:gap-6 mb-3 md:mb-4 text-xs md:text-sm">
                      <div>
                        <p className="text-gray-400 mb-1">TAs Assigned</p>
                        <p className="text-white font-semibold text-base md:text-lg">
                          {course.taCount || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 mb-1">Students</p>
                        <p className="text-white font-semibold text-base md:text-lg">
                          {course.studentCount || 0}
                        </p>
                      </div>
                    </div>

                    <Link href={`/courses/${course.id}/enroll`} className="mt-auto">
                      <GradientButton className="w-full flex items-center justify-center gap-2 text-sm md:text-base py-2 md:py-3">
                        Manage TAs
                        <ArrowRight className="w-3 h-3 md:w-4 md:h-4" />
                      </GradientButton>
                    </Link>
                  </GlassCard>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full">
                <GlassCard className="p-12 text-center">
                  <p className="text-gray-400 text-lg">
                    {searchQuery
                      ? `No courses found matching "${searchQuery}"`
                      : "No courses available"}
                  </p>
                </GlassCard>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

