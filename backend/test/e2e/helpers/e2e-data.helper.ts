import request from 'supertest';
import { getHttpServer } from '../e2e-setup';
import { UserRole } from '../../../src/auth/entities/user.entity';
import {
  QuestionType,
  Difficulty,
  SupportedLanguage,
} from '../../../src/questions/entities/question.entity';
import { SessionStatus } from '../../../src/sessions/entities/session.entity';

/**
 * E2E Data Helper for creating test data via HTTP API
 * All data is created through actual API endpoints
 */
export class E2EDataHelper {
  private counter = 0;

  /**
   * Generate unique identifier suffix
   */
  private unique(): string {
    this.counter++;
    return `${Date.now()}-${this.counter}`;
  }

  // ==================== COURSES ====================

  /**
   * Create a course via API
   */
  async createCourse(
    token: string,
    overrides: { name?: string; code?: string; description?: string } = {},
  ): Promise<{ id: string; name: string; code: string }> {
    const body = {
      name: overrides.name || `Test Course ${this.unique()}`,
      code: overrides.code || `TC${this.unique()}`,
      description: overrides.description || 'Test course description',
    };

    const response = await request(getHttpServer())
      .post('/courses')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    if (response.status !== 201) {
      throw new Error(
        `Failed to create course: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    return response.body;
  }

  // ==================== SHEETS ====================

  /**
   * Create a sheet via API
   */
  async createSheet(
    token: string,
    courseId: string,
    overrides: { title?: string; description?: string; isPublic?: boolean } = {},
  ): Promise<{ id: string; title: string; courseId: string }> {
    const body = {
      title: overrides.title || `Test Sheet ${this.unique()}`,
      description: overrides.description || 'Test sheet description',
      courseId,
      isPublic: overrides.isPublic ?? false,
    };

    const response = await request(getHttpServer())
      .post('/sheets')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    if (response.status !== 201) {
      throw new Error(
        `Failed to create sheet: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    return response.body;
  }

  // ==================== QUESTIONS ====================

  /**
   * Create a coding question via API
   */
  async createCodingQuestion(
    token: string,
    sheetId: string,
    overrides: {
      title?: string;
      description?: string;
      difficulty?: Difficulty;
      points?: number;
      language?: SupportedLanguage;
      starterCode?: string;
      testCases?: Array<{
        input: string;
        expectedOutput: string;
        isHidden?: boolean;
        points: number;
      }>;
    } = {},
  ): Promise<{ id: string; title: string; type: QuestionType }> {
    const body = {
      sheetId,
      type: QuestionType.CODING,
      title: overrides.title || `Coding Question ${this.unique()}`,
      description: overrides.description || 'Solve this coding problem',
      difficulty: overrides.difficulty || Difficulty.MEDIUM,
      points: overrides.points || 10,
      language: overrides.language || SupportedLanguage.PYTHON,
      starterCode: overrides.starterCode || '# Write your solution here',
      testCases: overrides.testCases || [
        { input: '1 2', expectedOutput: '3', isHidden: false, points: 5 },
        { input: '5 5', expectedOutput: '10', isHidden: true, points: 5 },
      ],
    };

    const response = await request(getHttpServer())
      .post('/questions')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    if (response.status !== 201) {
      throw new Error(
        `Failed to create coding question: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    return response.body;
  }

  /**
   * Create an MCQ question via API
   */
  async createMCQQuestion(
    token: string,
    sheetId: string,
    overrides: {
      title?: string;
      description?: string;
      difficulty?: Difficulty;
      points?: number;
      mcqOptions?: Array<{ text: string; isCorrect?: boolean }>;
    } = {},
  ): Promise<{ id: string; title: string; type: QuestionType; mcqOptions?: Array<{ id: string; text: string; isCorrect: boolean }> }> {
    const body = {
      sheetId,
      type: QuestionType.MCQ,
      title: overrides.title || `MCQ Question ${this.unique()}`,
      description: overrides.description || 'Choose the correct answer',
      difficulty: overrides.difficulty || Difficulty.EASY,
      points: overrides.points || 5,
      mcqOptions: overrides.mcqOptions || [
        { text: 'Option A', isCorrect: true },
        { text: 'Option B', isCorrect: false },
        { text: 'Option C', isCorrect: false },
        { text: 'Option D', isCorrect: false },
      ],
    };

    const response = await request(getHttpServer())
      .post('/questions')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    if (response.status !== 201) {
      throw new Error(
        `Failed to create MCQ question: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    return response.body;
  }

  // ==================== SESSIONS ====================

  /**
   * Create a session via API
   */
  async createSession(
    token: string,
    courseId: string,
    sheetIds: string[],
    overrides: {
      title?: string;
      description?: string;
      opensAt?: string;
      closesAt?: string;
      timeLimitMinutes?: number;
      maxAttempts?: number;
      maxParticipants?: number;
      passcode?: string;
      xpReward?: number;
    } = {},
  ): Promise<{ id: string; title: string; status: SessionStatus }> {
    const now = new Date();
    const body = {
      title: overrides.title || `Test Session ${this.unique()}`,
      description: overrides.description || 'Test session description',
      courseId,
      sheetIds,
      opensAt: overrides.opensAt || new Date(now.getTime() - 1000 * 60 * 60).toISOString(), // 1 hour ago
      closesAt: overrides.closesAt || new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString(), // 24 hours from now
      timeLimitMinutes: overrides.timeLimitMinutes,
      maxAttempts: overrides.maxAttempts,
      maxParticipants: overrides.maxParticipants,
      passcode: overrides.passcode,
      xpReward: overrides.xpReward,
    };

    const response = await request(getHttpServer())
      .post('/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    if (response.status !== 201) {
      throw new Error(
        `Failed to create session: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    return response.body;
  }

  /**
   * Create an active session (published, within time window)
   */
  async createActiveSession(
    token: string,
    courseId: string,
    sheetIds: string[],
    overrides: {
      title?: string;
      maxAttempts?: number;
    } = {},
  ): Promise<{ id: string; title: string; status: SessionStatus }> {
    const now = new Date();
    const session = await this.createSession(token, courseId, sheetIds, {
      ...overrides,
      opensAt: new Date(now.getTime() - 1000 * 60 * 60).toISOString(), // 1 hour ago
      closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString(), // 24 hours from now
    });

    // Publish the session
    const publishResponse = await request(getHttpServer())
      .post(`/sessions/${session.id}/publish`)
      .set('Authorization', `Bearer ${token}`);

    if (publishResponse.status !== 201) {
      throw new Error(
        `Failed to publish session: ${publishResponse.status} - ${JSON.stringify(publishResponse.body)}`,
      );
    }

    return publishResponse.body;
  }

  /**
   * Create a future session (upcoming)
   */
  async createUpcomingSession(
    token: string,
    courseId: string,
    sheetIds: string[],
    overrides: { title?: string } = {},
  ): Promise<{ id: string; title: string; status: SessionStatus }> {
    const now = new Date();
    return this.createSession(token, courseId, sheetIds, {
      ...overrides,
      opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(), // 1 hour from now
      closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString(), // 24 hours from now
    });
  }

  // ==================== SUBMISSIONS ====================

  /**
   * Submit a coding answer via API
   */
  async submitCodingAnswer(
    token: string,
    questionId: string,
    sessionId: string,
    code: string,
    language: SupportedLanguage = SupportedLanguage.PYTHON,
  ): Promise<{ id: string; status: string; score: number }> {
    const body = {
      questionId,
      sessionId,
      code,
      language,
    };

    const response = await request(getHttpServer())
      .post('/submissions')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    if (response.status !== 201) {
      throw new Error(
        `Failed to submit coding answer: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    return response.body;
  }

  /**
   * Submit an MCQ answer via API
   */
  async submitMCQAnswer(
    token: string,
    questionId: string,
    sessionId: string,
    selectedOptionId: string,
  ): Promise<{ id: string; status: string; score: number }> {
    const body = {
      questionId,
      sessionId,
      selectedOptionId,
    };

    const response = await request(getHttpServer())
      .post('/submissions')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

    if (response.status !== 201) {
      throw new Error(
        `Failed to submit MCQ answer: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    return response.body;
  }

  // ==================== COMPLETE SETUP ====================

  /**
   * Create a complete test environment with all entities
   */
  async createCompleteTestEnvironment(adminToken: string, taToken: string): Promise<{
    course: { id: string; name: string; code: string };
    sheet: { id: string; title: string };
    codingQuestion: { id: string; title: string };
    mcqQuestion: { id: string; title: string; mcqOptions?: Array<{ id: string; text: string; isCorrect: boolean }> };
    session: { id: string; title: string; status: SessionStatus };
  }> {
    // Create course (requires admin)
    const course = await this.createCourse(adminToken);

    // Create sheet (requires TA or admin)
    const sheet = await this.createSheet(taToken, course.id);

    // Create questions
    const codingQuestion = await this.createCodingQuestion(taToken, sheet.id);
    const mcqQuestion = await this.createMCQQuestion(taToken, sheet.id);

    // Create active session
    const session = await this.createActiveSession(taToken, course.id, [sheet.id]);

    return {
      course,
      sheet,
      codingQuestion,
      mcqQuestion,
      session,
    };
  }
}

/**
 * Create a new E2EDataHelper instance
 */
export function createE2EDataHelper(): E2EDataHelper {
  return new E2EDataHelper();
}

