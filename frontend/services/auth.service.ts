import { User, UserRole, AuthResponse, LoginCredentials } from "@/types";
import api from "@/lib/api";

class AuthService {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const payload: any = {
        email: credentials.email,
        password: credentials.password,
      };
      // Only include role if provided (for loose authorization during testing)
      // If not provided, backend will use user's actual role from database
      if (credentials.role) {
        payload.role = credentials.role;
      }
      const response = await api.post<AuthResponse>("/auth/login", payload);

      const { user, token } = response.data;

      // Store in localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem("auth_token", token);
        localStorage.setItem("user", JSON.stringify(user));
      }

      return { user, token };
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Login failed. Please check your credentials."
      );
    }
  }

  async register(data: {
    email: string;
    password: string;
    name: string;
    role: UserRole;
  }): Promise<AuthResponse> {
    try {
      const response = await api.post<AuthResponse>("/auth/register", data);

      const { user, token } = response.data;

      // Store in localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem("auth_token", token);
        localStorage.setItem("user", JSON.stringify(user));
      }

      return { user, token };
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Registration failed. Please try again."
      );
    }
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

