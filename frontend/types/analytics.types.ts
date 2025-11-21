import { Question } from "./question.types";
import { Session } from "./session.types";

export interface ParticipationData {
  date: string;
  submissions: number;
  uniqueStudents: number;
}

export interface QuestionAnalytics {
  questionId: string;
  question?: Question;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  averageTime: number;
  averageScore: number;
  difficultyScore: number;
}

export interface SessionAnalytics {
  sessionId: string;
  session?: Session;
  totalSubmissions: number;
  uniqueParticipants: number;
  averageScore: number;
  completionRate: number;
  questionAnalytics: QuestionAnalytics[];
}

export interface SubmissionHeatmapData {
  hour: number;
  day: number;
  submissions: number;
}

export interface TimeToSolveData {
  questionId: string;
  questionTitle: string;
  minTime: number;
  maxTime: number;
  avgTime: number;
  medianTime: number;
}

export interface TopStudent {
  userId: string;
  name: string;
  avatar?: string;
  totalScore: number;
  submissionsCount: number;
  averageScore: number;
}

