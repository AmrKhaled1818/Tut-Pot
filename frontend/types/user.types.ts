export enum UserRole {
  ADMIN = "ADMIN",
  TA = "TA",
  STUDENT = "STUDENT",
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  createdAt: Date;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  role?: UserRole;
}

