import { User, UserRole } from "@/types";
import api from "@/lib/api";

class UserService {
  async getAllUsers(role?: UserRole): Promise<User[]> {
    try {
      const params = role ? { role } : {};
      const response = await api.get<any[]>("/auth/users", { params });
      return response.data.map((user: any) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role as UserRole,
        avatar: user.avatar,
        createdAt: new Date(user.createdAt),
      }));
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch users"
      );
    }
  }

  async getTAs(): Promise<User[]> {
    return this.getAllUsers(UserRole.TA);
  }

  async getStudents(): Promise<User[]> {
    return this.getAllUsers(UserRole.STUDENT);
  }
}

export const userService = new UserService();

