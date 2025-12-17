"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole, User } from "@/types";
import { courseService } from "@/services/course.service";
import { userService } from "@/services/user.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";
import { Users, Search, X, Check, ArrowLeft } from "lucide-react";

function EnrollPageContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const courseId = params.id as string;

  const [course, setCourse] = useState<any>(null);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [enrolledUsers, setEnrolledUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isTA = user?.role === UserRole.TA;
  
  // Debug: Log user role to help diagnose issues
  useEffect(() => {
    if (user) {
      console.log("Current user role:", user.role, "isAdmin:", isAdmin, "isTA:", isTA);
    }
  }, [user, isAdmin, isTA]);

  useEffect(() => {
    if (courseId) {
      loadData();
    }
  }, [courseId]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const courseData = await courseService.getCourseById(courseId);
      
      if (!courseData) {
        setError("Course not found");
        setLoading(false);
        return;
      }

      setCourse(courseData);

      // Get enrolled users from the course (they're already in courseData)
      const enrolled = courseData?.enrolledUsers || [];

      // Fetch users separately with error handling
      let allUsers: User[] = [];
      try {
        allUsers = isAdmin ? await userService.getTAs() : await userService.getStudents();
        
        // Double-check: Filter to ensure only the correct role is shown
        const targetRole = isAdmin ? UserRole.TA : UserRole.STUDENT;
        allUsers = allUsers.filter((u) => {
          const matches = u.role === targetRole;
          if (!matches) {
            console.warn(`Filtered out user with wrong role: ${u.name} (${u.email}) - role: ${u.role}, expected: ${targetRole}`);
          }
          return matches;
        });
        
        console.log(`Loaded ${allUsers.length} ${isAdmin ? 'TAs' : 'students'} for enrollment`);
      } catch (userError: any) {
        console.error("Failed to load users:", userError);
        const errorDetails = userError.response?.data || userError.message || "Unknown error";
        console.error("Error details:", {
          status: userError.response?.status,
          statusText: userError.response?.statusText,
          data: errorDetails,
          url: userError.config?.url,
        });
        
        // If user fetch fails, still show enrolled users but show error
        const userType = isAdmin ? "TAs" : "students";
        const errorMsg = userError.response?.status === 404 
          ? `The ${userType} endpoint is not available. Please restart the backend server.`
          : userError.response?.status === 401
          ? `Authentication failed. Please log out and log back in.`
          : `Failed to load ${userType}. ${userError.response?.data?.message || userError.message || "Please refresh the page."}`;
        
        setError(errorMsg);
        setEnrolledUsers(enrolled.filter((u: any) => {
          const targetRole = isAdmin ? UserRole.TA : UserRole.STUDENT;
          return u.role === targetRole;
        }));
        setAvailableUsers([]);
        setLoading(false);
        return;
      }

      // Filter users based on role (additional safety check)
      const targetRole = isAdmin ? UserRole.TA : UserRole.STUDENT;
      const filteredUsers = allUsers.filter((u) => u.role === targetRole);
      const enrolledIds = enrolled.map((u: any) => u.id);

      setEnrolledUsers(enrolled.filter((u: any) => u.role === targetRole));
      setAvailableUsers(
        filteredUsers.filter((u) => !enrolledIds.includes(u.id))
      );
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || "Failed to load data";
      setError(errorMessage);
      console.error("Failed to load enrollment data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async (userId: string) => {
    setAssigning(userId);
    setError(null);
    try {
      // Find the user in available users to verify their role
      const userToEnroll = availableUsers.find((u) => u.id === userId);
      if (!userToEnroll) {
        setError("User not found in available list");
        setAssigning(null);
        return;
      }

      // Verify role before attempting enrollment
      const targetRole = isAdmin ? UserRole.TA : UserRole.STUDENT;
      if (userToEnroll.role !== targetRole) {
        setError(
          `Cannot enroll ${userToEnroll.name}. Expected role: ${targetRole}, but user has role: ${userToEnroll.role}`
        );
        setAssigning(null);
        return;
      }

      await courseService.enrollUser(courseId, userId);
      await loadData(); // Reload to update lists
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || "Failed to enroll user";
      setError(errorMessage);
      console.error("Failed to enroll user:", error);
    } finally {
      setAssigning(null);
    }
  };

  const handleUnenroll = async (userId: string) => {
    setAssigning(userId);
    setError(null);
    try {
      await courseService.unenrollUser(courseId, userId);
      await loadData(); // Reload to update lists
    } catch (error: any) {
      setError(error.message || "Failed to unenroll user");
      console.error("Failed to unenroll user:", error);
    } finally {
      setAssigning(null);
    }
  };

  const filteredAvailableUsers = availableUsers.filter((u) =>
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredEnrolledUsers = enrolledUsers.filter((u) =>
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.TA]}>
        <div className="min-h-screen bg-deep-navy flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  if (error && !course) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.TA]}>
        <div className="min-h-screen bg-deep-navy flex items-center justify-center">
          <GlassCard className="p-8">
            <p className="text-red-400 mb-4">{error}</p>
            <GradientButton onClick={() => router.back()}>Go Back</GradientButton>
          </GlassCard>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.TA]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-4"
          >
            <GradientButton
              variant="secondary"
              onClick={() => router.back()}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </GradientButton>
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                Manage {isAdmin ? "TAs" : "Students"}
              </h1>
              <p className="text-gray-400">
                {course?.name} ({course?.code})
              </p>
            </div>
          </motion.div>

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-4 rounded-lg bg-red-500/20 border border-red-500/50 text-red-200"
            >
              {error}
            </motion.div>
          )}

          {/* Search Bar */}
          <GlassCard className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder={`Search ${isAdmin ? "TAs" : "students"}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
              />
            </div>
          </GlassCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Available Users */}
            <GlassCard className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-primary-start/20 to-primary-end/20">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Available {isAdmin ? "TAs" : "Students"}
                  </h2>
                  <p className="text-sm text-gray-400">
                    {filteredAvailableUsers.length} {isAdmin ? "TAs" : "students"} available
                  </p>
                </div>
              </div>

              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {filteredAvailableUsers.length > 0 ? (
                  filteredAvailableUsers.map((user) => (
                    <motion.div
                      key={user.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-4 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="font-semibold text-white">{user.name}</p>
                          <p className="text-sm text-gray-400">{user.email}</p>
                        </div>
                        <GradientButton
                          onClick={() => handleEnroll(user.id)}
                          disabled={assigning === user.id}
                          size="sm"
                          variant="secondary"
                        >
                          {assigning === user.id ? (
                            "Assigning..."
                          ) : (
                            <>
                              <Check className="w-4 h-4 mr-2" />
                              Assign
                            </>
                          )}
                        </GradientButton>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <p className="text-gray-400 text-center py-8">
                    {searchQuery
                      ? `No ${isAdmin ? "TAs" : "students"} found matching "${searchQuery}"`
                      : `All ${isAdmin ? "TAs" : "students"} are already assigned to this course`}
                  </p>
                )}
              </div>
            </GlassCard>

            {/* Enrolled Users */}
            <GlassCard className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gradient-to-br from-success-green/20 to-electric-blue/20">
                  <Check className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Enrolled {isAdmin ? "TAs" : "Students"}
                  </h2>
                  <p className="text-sm text-gray-400">
                    {filteredEnrolledUsers.length} {isAdmin ? "TAs" : "students"} enrolled
                  </p>
                </div>
              </div>

              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {filteredEnrolledUsers.length > 0 ? (
                  filteredEnrolledUsers.map((user) => (
                    <motion.div
                      key={user.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-4 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="font-semibold text-white">{user.name}</p>
                          <p className="text-sm text-gray-400">{user.email}</p>
                        </div>
                        <button
                          onClick={() => handleUnenroll(user.id)}
                          disabled={assigning === user.id}
                          className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                        >
                          {assigning === user.id ? (
                            "Removing..."
                          ) : (
                            <>
                              <X className="w-4 h-4" />
                              Remove
                            </>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <p className="text-gray-400 text-center py-8">
                    {searchQuery
                      ? `No enrolled ${isAdmin ? "TAs" : "students"} found matching "${searchQuery}"`
                      : `No ${isAdmin ? "TAs" : "students"} enrolled in this course yet`}
                  </p>
                )}
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function EnrollPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-deep-navy flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      }
    >
      <EnrollPageContent />
    </Suspense>
  );
}

