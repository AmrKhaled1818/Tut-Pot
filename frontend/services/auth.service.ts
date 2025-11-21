import { User, UserRole, AuthResponse, LoginCredentials } from "@/types";

// Mock users for different roles
const mockUsers: Record<UserRole, User> = {
  [UserRole.ADMIN]: {
    id: "admin-1",
    email: "admin@bytebattle.com",
    name: "Admin User",
    role: UserRole.ADMIN,
    createdAt: new Date(),
  },
  [UserRole.TA]: {
    id: "ta-1",
    email: "ta@bytebattle.com",
    name: "TA User",
    role: UserRole.TA,
    createdAt: new Date(),
  },
  [UserRole.STUDENT]: {
    id: "student-1",
    email: "student@bytebattle.com",
    name: "Student User",
    role: UserRole.STUDENT,
    createdAt: new Date(),
  },
};

class AuthService {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Mock login - accept any credentials, use role from dropdown
    const role = credentials.role || UserRole.STUDENT;
    const user = mockUsers[role];
    const token = `mock-jwt-token-${user.id}-${Date.now()}`;

    // Store in localStorage for mock persistence
    if (typeof window !== "undefined") {
      localStorage.setItem("auth_token", token);
      localStorage.setItem("user", JSON.stringify(user));
    }

    return { user, token };
  }

  async logout(): Promise<void> {
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("user");
    }
  }

  async getCurrentUser(): Promise<User | null> {
    if (typeof window === "undefined") return null;

    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("auth_token");

    if (!storedUser || !token) return null;

    try {
      return JSON.parse(storedUser);
    } catch {
      return null;
    }
  }

  isAuthenticated(): boolean {
    if (typeof window === "undefined") return false;
    return !!localStorage.getItem("auth_token");
  }

  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("auth_token");
  }
}

export const authService = new AuthService();

