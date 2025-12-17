import { Course, CourseWithStats, User } from "@/types";
import api from "@/lib/api";

// Helper to transform backend course to frontend CourseWithStats
const transformCourse = (backendCourse: any): CourseWithStats => {
  const enrolledUsers = backendCourse.enrolledUsers || [];
  const sessions = backendCourse.sessions || [];
  
  // Calculate stats from enrolled users
  const studentCount = enrolledUsers.filter((u: any) => u.role === "STUDENT").length;
  const taCount = enrolledUsers.filter((u: any) => u.role === "TA").length;
  
  // Calculate active sessions based on current time (regardless of stored status)
  const now = new Date();
  const activeSessionsCount = sessions.filter((s: any) => {
    if (!s.opensAt || !s.closesAt) return false;
    const opensAt = new Date(s.opensAt);
    const closesAt = new Date(s.closesAt);
    // Session is active if current time is between opensAt and closesAt
    // and status is not DRAFT or CLOSED
    return opensAt <= now && closesAt >= now && s.status !== "DRAFT" && s.status !== "CLOSED";
  }).length;

  return {
    id: backendCourse.id,
    name: backendCourse.name,
    code: backendCourse.code,
    description: backendCourse.description,
    adminId: backendCourse.adminId,
    studentCount,
    taCount,
    activeSessionsCount,
    todayActivity: 0, // Backend doesn't provide this, default to 0
    createdAt: new Date(backendCourse.createdAt),
    updatedAt: new Date(backendCourse.updatedAt),
    enrolledUsers: enrolledUsers.map((u: any) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      avatar: u.avatar,
      createdAt: new Date(u.createdAt),
    })),
  };
};

class CourseService {
  async getAllCourses(): Promise<CourseWithStats[]> {
    try {
      const response = await api.get<any[]>("/courses");
      return response.data.map(transformCourse);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch courses"
      );
    }
  }

  async getCourseById(id: string): Promise<CourseWithStats | null> {
    try {
      const response = await api.get<any>(`/courses/${id}`);
      return transformCourse(response.data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw new Error(
        error.response?.data?.message || "Failed to fetch course"
      );
    }
  }

  async getCoursesByTA(taId: string): Promise<CourseWithStats[]> {
    // Backend filters courses based on user role - TAs only see courses they're enrolled in
    // The backend automatically filters based on the authenticated user's role
    return this.getAllCourses();
  }

  async getCoursesByStudent(studentId: string): Promise<CourseWithStats[]> {
    // Backend returns courses based on user role, so we can use getAllCourses
    return this.getAllCourses();
  }

  async createCourse(course: Omit<Course, "id" | "adminId" | "createdAt" | "updatedAt">): Promise<Course> {
    try {
      const response = await api.post<any>("/courses", {
        name: course.name,
        code: course.code,
        description: course.description,
      });
      
      const backendCourse = response.data;
      return {
        id: backendCourse.id,
        name: backendCourse.name,
        code: backendCourse.code,
        description: backendCourse.description,
        adminId: backendCourse.adminId,
        createdAt: new Date(backendCourse.createdAt),
        updatedAt: new Date(backendCourse.updatedAt),
      };
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to create course"
      );
    }
  }

  async deleteCourse(id: string): Promise<void> {
    try {
      await api.delete(`/courses/${id}`);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to delete course"
      );
    }
  }

  async enrollUser(courseId: string, userId: string): Promise<CourseWithStats> {
    try {
      const response = await api.post<any>(`/courses/${courseId}/enroll`, {
        userId,
      });
      return transformCourse(response.data);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to enroll user"
      );
    }
  }

  async unenrollUser(courseId: string, userId: string): Promise<CourseWithStats> {
    try {
      const response = await api.post<any>(`/courses/${courseId}/unenroll`, {
        userId,
      });
      return transformCourse(response.data);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to unenroll user"
      );
    }
  }
}

export const courseService = new CourseService();

