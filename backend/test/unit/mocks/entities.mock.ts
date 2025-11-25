/**
 * TutPot Backend Unit Tests - Entity Mocks
 *
 * This file contains mock entity factories for testing.
 */

import { generateTestUUID, createMockDate } from '../setup';
import { SessionStatus } from '../../../src/sessions/entities/session.entity';

/**
 * User Role Enum (mirrors src/auth/entities/user.entity.ts)
 */
export enum MockUserRole {
  ADMIN = 'ADMIN',
  TA = 'TA',
  STUDENT = 'STUDENT',
}

/**
 * Question Type Enum (mirrors src/questions/entities/question.entity.ts)
 */
export enum MockQuestionType {
  CODING = 'CODING',
  MCQ = 'MCQ',
  SHORT_ANSWER = 'SHORT_ANSWER',
  DIAGRAM = 'DIAGRAM',
}

/**
 * Difficulty Enum
 */
export enum MockDifficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
}

/**
 * Session Status Enum (re-export from actual entity)
 */
export { SessionStatus };

/**
 * Submission Status Enum
 */
export enum MockSubmissionStatus {
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  PENDING = 'PENDING',
}

/**
 * Creates a mock User entity
 */
export function createMockUser(overrides: Partial<{
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: MockUserRole;
  avatar: string;
  createdAt: Date;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    email: overrides.email || 'test@example.com',
    name: overrides.name || 'Test User',
    passwordHash: overrides.passwordHash || 'hashed-password',
    role: overrides.role || MockUserRole.STUDENT,
    avatar: overrides.avatar || null,
    createdAt: overrides.createdAt || new Date(),
    enrolledCourses: [],
  };
}

/**
 * Creates a mock Course entity
 */
export function createMockCourse(overrides: Partial<{
  id: string;
  name: string;
  code: string;
  description: string;
  adminId: string;
  admin: any;
  enrolledUsers: any[];
  sheets: any[];
  sessions: any[];
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    name: overrides.name || 'Test Course',
    code: overrides.code || 'CS101',
    description: overrides.description || 'A test course',
    adminId: overrides.adminId || generateTestUUID(),
    admin: overrides.admin || null,
    enrolledUsers: overrides.enrolledUsers || [],
    sheets: overrides.sheets || [],
    sessions: overrides.sessions || [],
    createdAt: overrides.createdAt || new Date(),
    updatedAt: overrides.updatedAt || new Date(),
  };
}

/**
 * Creates a mock Sheet entity
 */
export function createMockSheet(overrides: Partial<{
  id: string;
  title: string;
  description: string;
  courseId: string;
  course: any;
  isPublic: boolean;
  questions: any[];
  sessions: any[];
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    title: overrides.title || 'Test Sheet',
    description: overrides.description || 'A test sheet',
    courseId: overrides.courseId || generateTestUUID(),
    course: overrides.course || null,
    isPublic: overrides.isPublic ?? false,
    questions: overrides.questions || [],
    sessions: overrides.sessions || [],
    createdAt: overrides.createdAt || new Date(),
    updatedAt: overrides.updatedAt || new Date(),
  };
}

/**
 * Creates a mock Session entity
 */
export function createMockSession(overrides: Partial<{
  id: string;
  title: string;
  description: string;
  courseId: string;
  course: any;
  status: SessionStatus;
  opensAt: Date;
  closesAt: Date;
  timeLimitMinutes: number;
  maxAttempts: number;
  maxParticipants: number;
  passcode: string;
  xpReward: number;
  rules: string;
  sheets: any[];
  submissions: any[];
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    title: overrides.title || 'Test Session',
    description: overrides.description || 'A test session',
    courseId: overrides.courseId || generateTestUUID(),
    course: overrides.course || null,
    status: overrides.status || SessionStatus.DRAFT,
    opensAt: overrides.opensAt || createMockDate(-1), // Yesterday
    closesAt: overrides.closesAt || createMockDate(7), // Next week
    timeLimitMinutes: overrides.timeLimitMinutes ?? 60,
    maxAttempts: overrides.maxAttempts ?? 3,
    maxParticipants: overrides.maxParticipants ?? null,
    passcode: overrides.passcode || null,
    xpReward: overrides.xpReward ?? 100,
    rules: overrides.rules || null,
    sheets: overrides.sheets || [],
    submissions: overrides.submissions || [],
    createdAt: overrides.createdAt || new Date(),
    updatedAt: overrides.updatedAt || new Date(),
  };
}

/**
 * Creates a mock Question entity
 */
export function createMockQuestion(overrides: Partial<{
  id: string;
  sheetId: string;
  sheet: any;
  type: MockQuestionType;
  title: string;
  description: string;
  difficulty: MockDifficulty;
  points: number;
  tags: string[];
  language: string;
  starterCode: string;
  constraints: string;
  examples: any[];
  testCases: any[];
  mcqOptions: any[];
  createdAt: Date;
  updatedAt: Date;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    sheetId: overrides.sheetId || generateTestUUID(),
    sheet: overrides.sheet || null,
    type: overrides.type || MockQuestionType.CODING,
    title: overrides.title || 'Test Question',
    description: overrides.description || 'A test question description',
    difficulty: overrides.difficulty || MockDifficulty.MEDIUM,
    points: overrides.points ?? 10,
    tags: overrides.tags || ['test', 'algorithm'],
    language: overrides.language || 'python',
    starterCode: overrides.starterCode || 'def solution():\n    pass',
    constraints: overrides.constraints || '1 <= n <= 1000',
    examples: overrides.examples || [{ input: '1', output: '1', explanation: 'Simple case' }],
    testCases: overrides.testCases || [],
    mcqOptions: overrides.mcqOptions || [],
    createdAt: overrides.createdAt || new Date(),
    updatedAt: overrides.updatedAt || new Date(),
  };
}

/**
 * Creates a mock TestCase entity
 */
export function createMockTestCase(overrides: Partial<{
  id: string;
  questionId: string;
  question: any;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  points: number;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    questionId: overrides.questionId || generateTestUUID(),
    question: overrides.question || null,
    input: overrides.input || '5',
    expectedOutput: overrides.expectedOutput || '10',
    isHidden: overrides.isHidden ?? false,
    points: overrides.points ?? 5,
  };
}

/**
 * Creates a mock MCQOption entity
 */
export function createMockMCQOption(overrides: Partial<{
  id: string;
  questionId: string;
  question: any;
  text: string;
  isCorrect: boolean;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    questionId: overrides.questionId || generateTestUUID(),
    question: overrides.question || null,
    text: overrides.text || 'Option A',
    isCorrect: overrides.isCorrect ?? false,
  };
}

/**
 * Creates a mock Submission entity
 */
export function createMockSubmission(overrides: Partial<{
  id: string;
  questionId: string;
  question: any;
  sessionId: string;
  session: any;
  userId: string;
  user: any;
  code: string;
  selectedOptionId: string;
  answer: string;
  status: MockSubmissionStatus;
  score: number;
  maxScore: number;
  executionTime: number;
  memoryUsed: number;
  language: string;
  attemptNumber: number;
  testResults: any[];
  submittedAt: Date;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    questionId: overrides.questionId || generateTestUUID(),
    question: overrides.question || null,
    sessionId: overrides.sessionId || generateTestUUID(),
    session: overrides.session || null,
    userId: overrides.userId || generateTestUUID(),
    user: overrides.user || null,
    code: overrides.code || 'print("Hello")',
    selectedOptionId: overrides.selectedOptionId || null,
    answer: overrides.answer || null,
    status: overrides.status || MockSubmissionStatus.PENDING,
    score: overrides.score ?? 0,
    maxScore: overrides.maxScore ?? 10,
    executionTime: overrides.executionTime ?? 0.05,
    memoryUsed: overrides.memoryUsed ?? 256,
    language: overrides.language || 'python',
    attemptNumber: overrides.attemptNumber ?? 1,
    testResults: overrides.testResults || [],
    submittedAt: overrides.submittedAt || new Date(),
  };
}

/**
 * Creates a mock TestResult entity
 */
export function createMockTestResult(overrides: Partial<{
  id: string;
  submissionId: string;
  submission: any;
  testCaseId: string;
  testCase: any;
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  executionTime: number;
  memoryUsed: number;
  error: string;
}> = {}) {
  return {
    id: overrides.id || generateTestUUID(),
    submissionId: overrides.submissionId || generateTestUUID(),
    submission: overrides.submission || null,
    testCaseId: overrides.testCaseId || generateTestUUID(),
    testCase: overrides.testCase || null,
    passed: overrides.passed ?? true,
    input: overrides.input || '5',
    expectedOutput: overrides.expectedOutput || '10',
    actualOutput: overrides.actualOutput || '10',
    executionTime: overrides.executionTime ?? 0.05,
    memoryUsed: overrides.memoryUsed ?? 256,
    error: overrides.error || null,
  };
}

/**
 * Creates mock DTOs for testing
 */
export const mockDTOs = {
  registerDto: {
    email: 'newuser@example.com',
    password: 'password123',
    name: 'New User',
    role: MockUserRole.STUDENT,
  },
  loginDto: {
    email: 'test@example.com',
    password: 'password123',
  },
  createCourseDto: {
    name: 'Introduction to Programming',
    code: 'CS101',
    description: 'Learn the basics of programming',
  },
  createSheetDto: {
    title: 'Week 1 Problems',
    description: 'Practice problems for week 1',
    courseId: generateTestUUID(),
    isPublic: false,
  },
  createSessionDto: {
    title: 'Midterm Exam',
    description: 'Midterm examination',
    courseId: generateTestUUID(),
    opensAt: createMockDate(1).toISOString(),
    closesAt: createMockDate(2).toISOString(),
    timeLimitMinutes: 120,
    maxAttempts: 1,
    sheetIds: [],
  },
  createQuestionDto: {
    sheetId: generateTestUUID(),
    type: MockQuestionType.CODING,
    title: 'Two Sum',
    description: 'Find two numbers that add up to target',
    difficulty: MockDifficulty.EASY,
    points: 10,
    tags: ['array', 'hash-table'],
    language: 'python',
  },
  submitAnswerDto: {
    questionId: generateTestUUID(),
    sessionId: generateTestUUID(),
    code: 'def two_sum(nums, target):\n    pass',
    language: 'python',
  },
};
