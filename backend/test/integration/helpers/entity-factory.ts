/* eslint-disable @typescript-eslint/no-unused-vars */
import { EntityManager, Repository } from 'typeorm';
import { User, UserRole } from '../../../src/auth/entities/user.entity';
import { Course } from '../../../src/courses/entities/course.entity';
import { Sheet } from '../../../src/sheets/entities/sheet.entity';
import {
  Question,
  QuestionType,
  Difficulty,
  SupportedLanguage,
} from '../../../src/questions/entities/question.entity';
import { TestCase } from '../../../src/questions/entities/test-case.entity';
import { MCQOption } from '../../../src/questions/entities/mcq-option.entity';
import {
  Session,
  SessionStatus,
} from '../../../src/sessions/entities/session.entity';
import {
  Submission,
  SubmissionStatus,
} from '../../../src/submissions/entities/submission.entity';
import { TestResult } from '../../../src/submissions/entities/test-result.entity';
import * as bcrypt from 'bcrypt';

/**
 * Entity factory for creating test entities with actual database persistence
 */
export class EntityFactory {
  constructor(private entityManager: EntityManager) {}

  // User factories
  async createUser(overrides: Partial<User> = {}): Promise<User> {
    const userRepo = this.entityManager.getRepository(User);
    const user = userRepo.create({
      email: `test-${Date.now()}-${Math.random()}@example.com`,
      name: 'Test User',
      passwordHash: await bcrypt.hash('password123', 10),
      role: UserRole.STUDENT,
      ...overrides,
    });
    return userRepo.save(user);
  }

  async createAdmin(overrides: Partial<User> = {}): Promise<User> {
    return this.createUser({ role: UserRole.ADMIN, ...overrides });
  }

  async createTA(overrides: Partial<User> = {}): Promise<User> {
    return this.createUser({ role: UserRole.TA, ...overrides });
  }

  async createStudent(overrides: Partial<User> = {}): Promise<User> {
    return this.createUser({ role: UserRole.STUDENT, ...overrides });
  }

  // Course factory
  async createCourse(
    adminId: string,
    overrides: Partial<Course> = {},
  ): Promise<Course> {
    const courseRepo = this.entityManager.getRepository(Course);
    const course = courseRepo.create({
      name: `Test Course ${Date.now()}`,
      code: `TEST${Date.now()}`,
      adminId,
      ...overrides,
    });
    return courseRepo.save(course);
  }

  // Sheet factory
  async createSheet(
    courseId: string,
    overrides: Partial<Sheet> = {},
  ): Promise<Sheet> {
    const sheetRepo = this.entityManager.getRepository(Sheet);
    const sheet = sheetRepo.create({
      title: `Test Sheet ${Date.now()}`,
      courseId,
      isPublic: false,
      ...overrides,
    });
    return sheetRepo.save(sheet);
  }

  // Question factories
  async createCodingQuestion(
    sheetId: string,
    overrides: Partial<Question> = {},
  ): Promise<Question> {
    const questionRepo = this.entityManager.getRepository(Question);
    const question = questionRepo.create({
      sheetId,
      type: QuestionType.CODING,
      title: 'Test Coding Question',
      description: 'Solve this problem',
      difficulty: Difficulty.MEDIUM,
      points: 10,
      language: SupportedLanguage.PYTHON,
      ...overrides,
    });
    return questionRepo.save(question);
  }

  async createMCQQuestion(
    sheetId: string,
    overrides: Partial<Question> = {},
  ): Promise<Question> {
    const questionRepo = this.entityManager.getRepository(Question);
    const question = questionRepo.create({
      sheetId,
      type: QuestionType.MCQ,
      title: 'Test MCQ Question',
      description: 'Choose the correct answer',
      difficulty: Difficulty.EASY,
      points: 5,
      ...overrides,
    });
    return questionRepo.save(question);
  }

  // Test case factory
  async createTestCase(
    questionId: string,
    overrides: Partial<TestCase> = {},
  ): Promise<TestCase> {
    const testCaseRepo = this.entityManager.getRepository(TestCase);
    const testCase = testCaseRepo.create({
      questionId,
      input: '1 2',
      expectedOutput: '3',
      isHidden: false,
      points: 5,
      ...overrides,
    });
    return testCaseRepo.save(testCase);
  }

  // MCQ option factory
  async createMCQOption(
    questionId: string,
    overrides: Partial<MCQOption> = {},
  ): Promise<MCQOption> {
    const optionRepo = this.entityManager.getRepository(MCQOption);
    const option = optionRepo.create({
      questionId,
      text: 'Option 1',
      isCorrect: false,
      ...overrides,
    });
    return optionRepo.save(option);
  }

  // Session factory
  async createSession(
    courseId: string,
    overrides: Partial<Session> = {},
  ): Promise<Session> {
    const sessionRepo = this.entityManager.getRepository(Session);
    const now = new Date();
    const session = sessionRepo.create({
      title: `Test Session ${Date.now()}`,
      courseId,
      status: SessionStatus.DRAFT,
      opensAt: new Date(now.getTime() + 1000 * 60 * 60), // 1 hour from now
      closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 2), // 2 hours from now
      ...overrides,
    });
    return sessionRepo.save(session);
  }

  // Submission factory
  async createSubmission(
    questionId: string,
    sessionId: string,
    userId: string,
    overrides: Partial<Submission> = {},
  ): Promise<Submission> {
    const submissionRepo = this.entityManager.getRepository(Submission);
    const submission = submissionRepo.create({
      questionId,
      sessionId,
      userId,
      status: SubmissionStatus.PENDING,
      score: 0,
      maxScore: 10,
      attemptNumber: 1,
      ...overrides,
    });
    return submissionRepo.save(submission);
  }

  // Test result factory
  async createTestResult(
    submissionId: string,
    testCaseId: string,
    overrides: Partial<TestResult> = {},
  ): Promise<TestResult> {
    const testResultRepo = this.entityManager.getRepository(TestResult);
    const testResult = testResultRepo.create({
      submissionId,
      testCaseId,
      passed: false,
      ...overrides,
    });
    return testResultRepo.save(testResult);
  }
}

/**
 * Create EntityFactory instance
 */
export function createEntityFactory(
  entityManager: EntityManager,
): EntityFactory {
  return new EntityFactory(entityManager);
}
