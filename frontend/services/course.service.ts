import { Course, CourseWithStats } from "@/types";

// Mock courses data
const mockCourses: CourseWithStats[] = [
  {
    id: "course-1",
    name: "Data Structures and Algorithms",
    code: "CS201",
    description: "Introduction to fundamental data structures and algorithms",
    adminId: "admin-1",
    studentCount: 150,
    taCount: 5,
    activeSessionsCount: 3,
    todayActivity: 47,
    createdAt: new Date("2024-01-15"),
    updatedAt: new Date("2024-12-01"),
  },
  {
    id: "course-2",
    name: "Object-Oriented Programming",
    code: "CS102",
    description: "Principles of OOP with Java and design patterns",
    adminId: "admin-1",
    studentCount: 200,
    taCount: 8,
    activeSessionsCount: 2,
    todayActivity: 62,
    createdAt: new Date("2024-01-10"),
    updatedAt: new Date("2024-12-01"),
  },
  {
    id: "course-3",
    name: "Software Engineering",
    code: "CS301",
    description: "Software development lifecycle and methodologies",
    adminId: "admin-1",
    studentCount: 120,
    taCount: 4,
    activeSessionsCount: 1,
    todayActivity: 28,
    createdAt: new Date("2024-02-01"),
    updatedAt: new Date("2024-11-28"),
  },
];

class CourseService {
  async getAllCourses(): Promise<CourseWithStats[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockCourses;
  }

  async getCourseById(id: string): Promise<CourseWithStats | null> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return mockCourses.find((c) => c.id === id) || null;
  }

  async getCoursesByTA(taId: string): Promise<CourseWithStats[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    // Mock: return all courses for now
    return mockCourses;
  }

  async getCoursesByStudent(studentId: string): Promise<CourseWithStats[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    // Mock: return all courses for now
    return mockCourses;
  }

  async createCourse(course: Omit<Course, "id" | "createdAt" | "updatedAt">): Promise<Course> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const newCourse: Course = {
      ...course,
      id: `course-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return newCourse;
  }
}

export const courseService = new CourseService();

