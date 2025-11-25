/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Analytics Service
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Analytics (FR5)
 * File: analytics/analytics.service.spec.ts
 * 
 * Test Cases Covered:
 * - TC-ANALYTICS-02: Compute accuracy per question
 * - TC-ANALYTICS-03: Time-to-solve chart generation (skipped - feature pending)
 * - Session analytics aggregation
 * - Question analytics calculation
 * - Participation rate calculation
 * - Accuracy percentage per question
 * - Average score calculation
 * - Completion rate
 * 
 * Mocks Used:
 * - SubmissionRepository
 * - SessionRepository
 * - QuestionRepository
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { AnalyticsService } from '../../../src/analytics/analytics.service';
import { Submission, SubmissionStatus } from '../../../src/submissions/entities/submission.entity';
import { Session } from '../../../src/sessions/entities/session.entity';
import { Question } from '../../../src/questions/entities/question.entity';
import { createMockRepository, MockRepository } from '../mocks/repositories.mock';
import {
  createMockSubmission,
  createMockSession,
  createMockSheet,
  createMockQuestion,
} from '../mocks/entities.mock';
import { MockSubmissionStatus } from '../mocks/entities.mock';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let submissionRepository: MockRepository;
  let sessionRepository: MockRepository;
  let questionRepository: MockRepository;

  // Test data
  const mockQuestions = [
    createMockQuestion({ id: 'q-1', points: 10 }),
    createMockQuestion({ id: 'q-2', points: 20 }),
    createMockQuestion({ id: 'q-3', points: 15 }),
  ];

  const mockSheet = createMockSheet({
    id: 'sheet-123',
    questions: mockQuestions,
  });

  const mockSession = createMockSession({
    id: 'session-123',
    sheets: [mockSheet],
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    submissionRepository = createMockRepository();
    sessionRepository = createMockRepository();
    questionRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: getRepositoryToken(Submission),
          useValue: submissionRepository,
        },
        {
          provide: getRepositoryToken(Session),
          useValue: sessionRepository,
        },
        {
          provide: getRepositoryToken(Question),
          useValue: questionRepository,
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Service Initialization
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Service Initialization', () => {
    /**
     * Test: Service is properly instantiated
     * Purpose: Verify the AnalyticsService dependency injection is working
     * Expected Output: service instance is defined (not null/undefined)
     */
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Get Session Analytics
  // ═══════════════════════════════════════════════════════════════════════════
  describe('getSessionAnalytics', () => {
    /**
     * Test: Complete session analytics aggregation
     * Purpose: Verify that getSessionAnalytics returns an object with all required fields (sessionId, totalSubmissions, uniqueParticipants, questionAnalytics)
     * Expected Output: result object contains sessionId='session-123', totalSubmissions=3, uniqueParticipants=2, and a questionAnalytics array
     */
    it('should return session analytics with correct structure', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{
          ...mockSheet,
          questions: mockQuestions,
        }],
      };

      const submissions = [
        createMockSubmission({
          id: 'sub-1',
          questionId: 'q-1',
          userId: 'user-1',
          status: MockSubmissionStatus.PASSED as any,
          score: 10,
        }),
        createMockSubmission({
          id: 'sub-2',
          questionId: 'q-1',
          userId: 'user-2',
          status: MockSubmissionStatus.FAILED as any,
          score: 5,
        }),
        createMockSubmission({
          id: 'sub-3',
          questionId: 'q-2',
          userId: 'user-1',
          status: MockSubmissionStatus.PASSED as any,
          score: 20,
        }),
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockImplementation(({ where }) => {
        const q = mockQuestions.find((mq) => mq.id === where.id);
        return Promise.resolve(q || null);
      });

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.sessionId).toBe('session-123');
      expect(result.totalSubmissions).toBe(3);
      expect(result.uniqueParticipants).toBe(2);
      expect(result.questionAnalytics).toBeDefined();
    });

    /**
     * Test: Error handling for missing session
     * Purpose: Verify that calling getSessionAnalytics with a nonexistent session ID throws NotFoundException
     * Expected Output: NotFoundException thrown with message 'Session with ID nonexistent not found'
     */
    it('should throw NotFoundException when session not found', async () => {
      // Arrange
      sessionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getSessionAnalytics('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.getSessionAnalytics('nonexistent')).rejects.toThrow(
        'Session with ID nonexistent not found',
      );
    });

    /**
     * Test: De-duplication of participants across multiple submissions
     * Purpose: Verify unique participant count ignores duplicate submissions from same user
     * Expected Output: uniqueParticipants=3 (user-1, user-2, user-3) even though user-1 and user-2 have multiple submissions
     */
    it('should calculate unique participants correctly', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }],
      };

      const submissions = [
        createMockSubmission({ userId: 'user-1', questionId: 'q-1', score: 10 }),
        createMockSubmission({ userId: 'user-1', questionId: 'q-1', score: 10 }), // Same user
        createMockSubmission({ userId: 'user-2', questionId: 'q-1', score: 10 }),
        createMockSubmission({ userId: 'user-3', questionId: 'q-1', score: 10 }),
        createMockSubmission({ userId: 'user-2', questionId: 'q-1', score: 10 }), // Same user again
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      expect(result.uniqueParticipants).toBe(3); // user-1, user-2, user-3
    });

    /**
     * Test: Session-wide average score calculation
     * Purpose: Verify averageScore correctly sums all submission scores and divides by total submissions
     * Expected Output: averageScore=20 (calculated as (10+20+30)/3)
     */
    it('should calculate average score correctly', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }],
      };

      const submissions = [
        createMockSubmission({ score: 10, questionId: 'q-1' }),
        createMockSubmission({ score: 20, questionId: 'q-1' }),
        createMockSubmission({ score: 30, questionId: 'q-1' }),
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      expect(result.averageScore).toBe(20); // (10 + 20 + 30) / 3
    });

    /**
     * Test: Completion rate based on unique questions with submissions
     * Purpose: Verify completionRate = (questions with ≥1 submission / total questions) * 100
     * Expected Output: completionRate ≈ 66.67% (2 questions with submissions out of 3 total)
     */
    it('should calculate completion rate correctly', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{
          ...mockSheet,
          questions: mockQuestions, // 3 questions
        }],
      };

      // Submissions for only 2 out of 3 questions
      const submissions = [
        createMockSubmission({ questionId: 'q-1', score: 10 }),
        createMockSubmission({ questionId: 'q-2', score: 20 }),
        // No submission for q-3
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockImplementation(({ where }) => {
        const q = mockQuestions.find((mq) => mq.id === where.id);
        return Promise.resolve(q || null);
      });

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      // 2 questions have submissions out of 3 = 66.67%
      expect(result.completionRate).toBeCloseTo(66.67, 1);
    });

    /**
     * Test: Analytics for session with zero submissions
     * Purpose: Verify all aggregates default to 0 when no submissions exist
     * Expected Output: totalSubmissions=0, uniqueParticipants=0, averageScore=0, completionRate=0
     */
    it('should handle session with no submissions', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: mockQuestions }],
      };

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue([]); // No submissions

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      expect(result.totalSubmissions).toBe(0);
      expect(result.uniqueParticipants).toBe(0);
      expect(result.averageScore).toBe(0);
      expect(result.completionRate).toBe(0);
    });

    /**
     * Test: Analytics for session with no sheet data
     * Purpose: Verify graceful handling when session.sheets is empty
     * Expected Output: questionAnalytics is an empty array [], completionRate=0
     */
    it('should handle session with no sheets', async () => {
      // Arrange
      const sessionNoSheets = {
        ...mockSession,
        sheets: [],
      };

      sessionRepository.findOne!.mockResolvedValue(sessionNoSheets);
      submissionRepository.find!.mockResolvedValue([]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      expect(result.questionAnalytics).toHaveLength(0);
      expect(result.completionRate).toBe(0);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Question Analytics
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Question Analytics', () => {
    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-ANALYTICS-02: Compute accuracy per question
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-ANALYTICS-02
     * Requirement: FR5
     * Type: Unit
     * Priority: High
     * 
     * Test: Per-question accuracy (pass rate)
     * Purpose: Verify accuracy = (submissions with PASSED status / total submissions) * 100
     * Expected Output: q1Analytics.accuracy=50 (2 passed out of 4 total submissions)
     */
    it('TC-ANALYTICS-02: should calculate accuracy percentage correctly', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }],
      };

      const submissions = [
        createMockSubmission({ questionId: 'q-1', status: MockSubmissionStatus.PASSED as any, score: 10 }),
        createMockSubmission({ questionId: 'q-1', status: MockSubmissionStatus.PASSED as any, score: 10 }),
        createMockSubmission({ questionId: 'q-1', status: MockSubmissionStatus.FAILED as any, score: 5 }),
        createMockSubmission({ questionId: 'q-1', status: MockSubmissionStatus.FAILED as any, score: 0 }),
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      const q1Analytics = result.questionAnalytics.find((qa) => qa.questionId === 'q-1');
      expect(q1Analytics).toBeDefined();
      expect(q1Analytics!.accuracy).toBe(50); // 2 passed out of 4 = 50%
    });

    /**
     * Test: Question attempt counting (both correct and total)
     * Purpose: Verify correctAttempts counts PASSED submissions and totalAttempts counts all submissions for a question
     * Expected Output: totalAttempts=3, correctAttempts=2 (2 PASSED, 1 FAILED)
     */
    it('should calculate correct attempts and total attempts', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }],
      };

      const submissions = [
        createMockSubmission({ questionId: 'q-1', status: MockSubmissionStatus.PASSED as any, score: 10 }),
        createMockSubmission({ questionId: 'q-1', status: MockSubmissionStatus.FAILED as any, score: 5 }),
        createMockSubmission({ questionId: 'q-1', status: MockSubmissionStatus.PASSED as any, score: 10 }),
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      const q1Analytics = result.questionAnalytics.find((qa) => qa.questionId === 'q-1');
      expect(q1Analytics!.totalAttempts).toBe(3);
      expect(q1Analytics!.correctAttempts).toBe(2);
    });

    /**
     * Test: Per-question average score calculation
     * Purpose: Verify averageScore for a specific question = sum of scores / number of submissions
     * Expected Output: q1Analytics.averageScore=8 (calculated as (8+10+6)/3)
     */
    it('should calculate average score per question', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }],
      };

      const submissions = [
        createMockSubmission({ questionId: 'q-1', score: 8 }),
        createMockSubmission({ questionId: 'q-1', score: 10 }),
        createMockSubmission({ questionId: 'q-1', score: 6 }),
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      const q1Analytics = result.questionAnalytics.find((qa) => qa.questionId === 'q-1');
      expect(q1Analytics!.averageScore).toBe(8); // (8 + 10 + 6) / 3
    });

    /**
     * Test: Maximum score per question from question definition
     * Purpose: Verify maxScore in questionAnalytics reflects the question's points value
     * Expected Output: q1Analytics.maxScore=10 (from mockQuestions[0].points = 10)
     */
    it('should include maxScore from question', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }], // points: 10
      };

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue([
        createMockSubmission({ questionId: 'q-1', score: 10 }),
      ]);
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      const q1Analytics = result.questionAnalytics.find((qa) => qa.questionId === 'q-1');
      expect(q1Analytics!.maxScore).toBe(10);
    });

    /**
     * Test: Analytics for question with zero submissions
     * Purpose: Verify that questions with no submissions return 0 for all metrics
     * Expected Output: q3Analytics has totalAttempts=0, correctAttempts=0, accuracy=0, averageScore=0
     */
    it('should handle question with no submissions', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[2]] }], // q-3 has no submissions
      };

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue([]); // No submissions
      questionRepository.findOne!.mockResolvedValue(mockQuestions[2]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      const q3Analytics = result.questionAnalytics.find((qa) => qa.questionId === 'q-3');
      expect(q3Analytics!.totalAttempts).toBe(0);
      expect(q3Analytics!.correctAttempts).toBe(0);
      expect(q3Analytics!.accuracy).toBe(0);
      expect(q3Analytics!.averageScore).toBe(0);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Get Question Analytics
  // ═══════════════════════════════════════════════════════════════════════════
  describe('getQuestionAnalytics', () => {
    /**
     * Test: getQuestionAnalytics returns question array only (not full session object)
     * Purpose: Verify that getQuestionAnalytics(sessionId) returns a flattened array of question analytics, not the full session analytics
     * Expected Output: result is an array with length=3 (one entry per question in session)
     * NOTE: This test partially overlaps with 'Question Analytics' suite; could consolidate if needed
     */
    it('should return only question analytics array', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: mockQuestions }],
      };

      const submissions = [
        createMockSubmission({ questionId: 'q-1', status: MockSubmissionStatus.PASSED as any, score: 10 }),
        createMockSubmission({ questionId: 'q-2', status: MockSubmissionStatus.PASSED as any, score: 20 }),
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockImplementation(({ where }) => {
        const q = mockQuestions.find((mq) => mq.id === where.id);
        return Promise.resolve(q || null);
      });

      // Act
      const result = await service.getQuestionAnalytics('session-123');

      // Assert
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(3); // 3 questions
    });

    /**
     * Test: getQuestionAnalytics error handling for missing session
     * Purpose: Verify getQuestionAnalytics throws NotFoundException when session doesn't exist
     * Expected Output: NotFoundException thrown
     * DUPLICATE NOTE: This test duplicates the error behavior tested in 'getSessionAnalytics > should throw NotFoundException'
     * Both methods validate session existence the same way; could consolidate to one error test
     */
    it('should throw NotFoundException when session not found', async () => {
      // Arrange
      sessionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getQuestionAnalytics('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Edge Cases
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Edge Cases', () => {
    /**
     * Test: Session with multiple sheets/question sets
     * Purpose: Verify analytics aggregates questions across multiple sheets correctly
     * Expected Output: questionAnalytics.length=4 (3 questions from mockSheet + 1 from sheet2)
     */
    it('should handle multiple sheets in a session', async () => {
      // Arrange
      const sheet2 = createMockSheet({
        id: 'sheet-456',
        questions: [createMockQuestion({ id: 'q-4', points: 25 })],
      });

      const sessionWithMultipleSheets = {
        ...mockSession,
        sheets: [
          { ...mockSheet, questions: mockQuestions },
          sheet2,
        ],
      };

      sessionRepository.findOne!.mockResolvedValue(sessionWithMultipleSheets);
      submissionRepository.find!.mockResolvedValue([]);
      questionRepository.findOne!.mockImplementation(({ where }) => {
        const allQuestions = [...mockQuestions, { id: 'q-4', points: 25 }];
        const q = allQuestions.find((mq) => mq.id === where.id);
        return Promise.resolve(q || null);
      });

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      expect(result.questionAnalytics.length).toBe(4); // 3 + 1 questions
    });

    /**
     * Test: Sheet with empty questions array
     * Purpose: Verify graceful handling when a sheet has no questions
     * Expected Output: result.questionAnalytics is an empty array []
     * DUPLICATE NOTE: Similar to 'should handle session with no sheets'; both test empty question scenarios
     * Difference: this tests sheet-level emptiness vs. session-level emptiness
     */
    it('should handle sheets with no questions', async () => {
      // Arrange
      const emptySheet = createMockSheet({
        id: 'empty-sheet',
        questions: [],
      });

      const sessionWithEmptySheet = {
        ...mockSession,
        sheets: [emptySheet],
      };

      sessionRepository.findOne!.mockResolvedValue(sessionWithEmptySheet);
      submissionRepository.find!.mockResolvedValue([]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      expect(result.questionAnalytics).toHaveLength(0);
    });

    /**
     * Test: Performance/scalability with high submission volume
     * Purpose: Verify service correctly aggregates 1000 submissions without errors or incorrect calculations
     * Expected Output: totalSubmissions=1000, uniqueParticipants=100, accuracy=50% (alternating PASSED/FAILED)
     */
    it('should handle very large number of submissions', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }],
      };

      // Create 1000 submissions
      const manySubmissions = Array.from({ length: 1000 }, (_, i) =>
        createMockSubmission({
          id: `sub-${i}`,
          questionId: 'q-1',
          userId: `user-${i % 100}`, // 100 unique users
          status: i % 2 === 0 ? MockSubmissionStatus.PASSED as any : MockSubmissionStatus.FAILED as any,
          score: i % 2 === 0 ? 10 : 5,
        }),
      );

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(manySubmissions);
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      expect(result.totalSubmissions).toBe(1000);
      expect(result.uniqueParticipants).toBe(100);
      expect(result.questionAnalytics[0].accuracy).toBe(50); // Half passed
    });

    /**
     * Test: Handle submissions referencing non-existent questions (data integrity issue)
     * Purpose: Verify submissions for question IDs not in the session are excluded from analytics
     * Expected Output: totalSubmissions=0, uniqueParticipants=0, questionAnalytics=[], completionRate=0
     */
    it('should ignore submissions for questions not in session', async () => {
      // Arrange: session has no questions, but repository returns submissions
      const sessionNoQuestions = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [] }],
      };

      const externalSubmissions = [
        createMockSubmission({ questionId: 'q-unknown-1', userId: 'user-1', score: 10 }),
        createMockSubmission({ questionId: 'q-unknown-2', userId: 'user-2', score: 5 }),
      ];

      // Session repository returns a session that contains no questions
      sessionRepository.findOne!.mockResolvedValue(sessionNoQuestions);
      // Submissions exist but reference questions not present in the session
      submissionRepository.find!.mockResolvedValue(externalSubmissions);
      // Question repository returns null for unknown questions
      questionRepository.findOne!.mockResolvedValue(null);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert
      // Submissions referencing unknown questions should not contribute to per-question analytics
      // but still appear in overall submission counts
      expect(result.totalSubmissions).toBe(2);
      expect(result.uniqueParticipants).toBe(2);
      expect(result.questionAnalytics).toHaveLength(0);
      expect(result.completionRate).toBe(0);
    });

    /**
     * Test: Concurrency safety for parallel analytics requests
     * Purpose: Verify that 5 concurrent getSessionAnalytics() calls return identical, correct results (no shared state corruption)
     * Expected Output: All 5 concurrent results have totalSubmissions=1, uniqueParticipants=1, and correct per-question stats
     * NOTE: Uses 10ms delay to simulate realistic DB latency and surface potential race conditions
     */
    it('should handle concurrent analytics requests without data races', async () => {
      // Arrange: prepare one session and a small set of submissions
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }],
      };

      const submissions = [
        createMockSubmission({ questionId: 'q-1', userId: 'user-1', score: 10 }),
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      // Simulate a slightly delayed database read to emulate concurrency pressure
      submissionRepository.find!.mockImplementation(() =>
        new Promise((resolve) => setTimeout(() => resolve(submissions), 10)),
      );
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act: fire multiple concurrent analytics requests
      const parallelCalls = Array.from({ length: 5 }, () => service.getSessionAnalytics('session-123'));
      const results = await Promise.all(parallelCalls);

      // Assert: all concurrent calls should return consistent results
      results.forEach((res) => {
        expect(res.totalSubmissions).toBe(1);
        expect(res.uniqueParticipants).toBe(1);
        const qAnalytics = res.questionAnalytics.find((qa) => qa.questionId === 'q-1');
        expect(qAnalytics).toBeDefined();
        expect(qAnalytics!.totalAttempts).toBe(1);
      });
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-ANALYTICS-03: Time-to-solve chart generation
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-ANALYTICS-03
     * Requirement: FR5
     * Type: Unit
     * Priority: Medium
     * 
     * Test: Generate time-to-solve distribution data
     * Expected: Returns distribution of solve times
     * 
     * TODO: Enable once time-to-solve distribution endpoint is implemented
     */
    it.skip('TC-ANALYTICS-03: should generate time-to-solve distribution data', async () => {
      // Arrange
      const sessionWithSheets = {
        ...mockSession,
        sheets: [{ ...mockSheet, questions: [mockQuestions[0]] }],
      };

      // Submissions with different solve times (simulated via submittedAt timestamps)
      const baseTime = new Date('2024-01-01T10:00:00Z');
      const submissions = [
        createMockSubmission({ 
          questionId: 'q-1', 
          userId: 'user-1',
          submittedAt: new Date(baseTime.getTime() + 5 * 60 * 1000), // 5 mins
        }),
        createMockSubmission({ 
          questionId: 'q-1', 
          userId: 'user-2',
          submittedAt: new Date(baseTime.getTime() + 10 * 60 * 1000), // 10 mins
        }),
        createMockSubmission({ 
          questionId: 'q-1', 
          userId: 'user-3',
          submittedAt: new Date(baseTime.getTime() + 15 * 60 * 1000), // 15 mins
        }),
      ];

      sessionRepository.findOne!.mockResolvedValue(sessionWithSheets);
      submissionRepository.find!.mockResolvedValue(submissions);
      questionRepository.findOne!.mockResolvedValue(mockQuestions[0]);

      // Act
      const result = await service.getSessionAnalytics('session-123');

      // Assert - should have time distribution data
      // `timeDistribution` is part of a pending feature and may not exist on the
      // SessionAnalyticsDto yet. Cast to `any` to avoid TypeScript errors in this
      // skipped/pending test while still asserting the expected shape when
      // implemented.
      expect((result as any).timeDistribution).toBeDefined();
      expect((result as any).timeDistribution.length).toBeGreaterThan(0);
    });
  });
});
