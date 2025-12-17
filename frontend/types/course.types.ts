import { User } from "./user.types";

export interface Course {
  id: string;
  name: string;
  code: string;
  description?: string;
  adminId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CourseRoster {
  courseId: string;
  studentIds: string[];
  taIds: string[];
}

export interface CourseWithStats extends Course {
  studentCount: number;
  taCount: number;
  activeSessionsCount: number;
  todayActivity: number;
  enrolledUsers?: User[];
}

