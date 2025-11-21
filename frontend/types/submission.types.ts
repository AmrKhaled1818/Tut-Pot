import { Question } from "./question.types";
import { User } from "./user.types";

export enum SubmissionStatus {
  PENDING = "PENDING",
  RUNNING = "RUNNING",
  PASSED = "PASSED",
  FAILED = "FAILED",
  ERROR = "ERROR",
}

export interface TestResult {
  testCaseId: string;
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput?: string;
  error?: string;
  executionTime?: number;
  memoryUsed?: number;
}

export interface Submission {
  id: string;
  questionId: string;
  question?: Question;
  sessionId: string;
  userId: string;
  user?: User;
  code?: string;
  selectedOptionId?: string; // For MCQ
  answer?: string; // For short answer
  status: SubmissionStatus;
  testResults?: TestResult[];
  score: number;
  maxScore: number;
  executionTime?: number;
  memoryUsed?: number;
  language?: string;
  attemptNumber: number;
  submittedAt: Date;
}

export interface CreateSubmissionInput {
  questionId: string;
  sessionId: string;
  code?: string;
  selectedOptionId?: string;
  answer?: string;
  language?: string;
}

export interface GradingResult {
  submissionId: string;
  status: SubmissionStatus;
  testResults: TestResult[];
  score: number;
  maxScore: number;
  executionTime?: number;
  memoryUsed?: number;
  feedback?: string;
}

