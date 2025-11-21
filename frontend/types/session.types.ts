import { Sheet } from "./sheet.types";

export enum SessionStatus {
  DRAFT = "DRAFT",
  UPCOMING = "UPCOMING",
  ACTIVE = "ACTIVE",
  CLOSED = "CLOSED",
}

export interface Session {
  id: string;
  title: string;
  description?: string;
  courseId: string;
  sheetIds: string[];
  sheets?: Sheet[];
  status: SessionStatus;
  opensAt: Date;
  closesAt: Date;
  timeLimitMinutes?: number;
  maxAttempts?: number;
  xpReward: number;
  rules?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSessionInput {
  title: string;
  description?: string;
  courseId: string;
  sheetIds: string[];
  opensAt: Date;
  closesAt: Date;
  timeLimitMinutes?: number;
  maxAttempts?: number;
  xpReward: number;
  rules?: string;
}

export interface SessionWithProgress extends Session {
  totalQuestions: number;
  attemptedQuestions: number;
  studentProgress?: number;
}

