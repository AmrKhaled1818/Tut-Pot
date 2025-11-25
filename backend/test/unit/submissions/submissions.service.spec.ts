/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Submissions Service
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Submissions (FR4)
 * File: submissions/submissions.service.spec.ts
 * 
 * Test Cases Covered:
 * - Submit answer flow
 * - Validation (session active, max attempts)
 * - Grading integration
 * - Test result storage
 * - Submission retrieval
 * 
 * Mocks Used:
 * - SubmissionRepository
 * - QuestionRepository
 * - SessionRepository
 * - TestResultRepository
 * - GraderService
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';

import { SubmissionsService } from '../../../src/submissions/submissions.service';
import { Submission } from '../../../src/submissions/entities/submission.entity';
import { TestResult } from '../../../src/submissions/entities/test-result.entity';
import { Question, SupportedLanguage } from '../../../src/questions/entities/question.entity';
import { Session } from '../../../src/sessions/entities/session.entity';
import { GraderService } from '../../../src/submissions/grader/grader.service';
import { createMockRepository, MockRepository } from '../mocks/repositories.mock';
import { createMockGraderService } from '../mocks/services.mock';
import {
  createMockSubmission,
  createMockQuestion,
  createMockSession,
  createMockTestCase,
  createMockMCQOption,
  MockQuestionType,
  SessionStatus,
  MockSubmissionStatus,
} from '../mocks/entities.mock';

describe('SubmissionsService', () => {
  let service: SubmissionsService;
  let submissionRepository: MockRepository;
  let questionRepository: MockRepository;
  let sessionRepository: MockRepository;
  let testResultRepository: MockRepository;
  let graderService: ReturnType<typeof createMockGraderService>;

  // Test data
  const mockQuestion = {
    ...createMockQuestion({
      id: 'question-123',
      type: MockQuestionType.CODING,
      points: 20,
    }),
    testCases: [
      createMockTestCase({ id: 'tc-1', points: 10 }),
      createMockTestCase({ id: 'tc-2', points: 10 }),
    ],
    mcqOptions: [],
  };

  const mockMCQQuestion = {
    ...createMockQuestion({
      id: 'mcq-question-123',
      type: MockQuestionType.MCQ,
      points: 5,
    }),
    testCases: [],
    mcqOptions: [
      createMockMCQOption({ id: 'opt-1', isCorrect: true }),
      createMockMCQOption({ id: 'opt-2', isCorrect: false }),
    ],
  };

  const mockActiveSession = createMockSession({
    id: 'session-123',
    status: SessionStatus.ACTIVE,
    maxAttempts: 3,
  });

  const mockClosedSession = createMockSession({
    id: 'closed-session',
    status: SessionStatus.CLOSED,
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    submissionRepository = createMockRepository();
    questionRepository = createMockRepository();
    sessionRepository = createMockRepository();
    testResultRepository = createMockRepository();
    graderService = createMockGraderService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubmissionsService,
        {
          provide: getRepositoryToken(Submission),
          useValue: submissionRepository,
        },
        {
          provide: getRepositoryToken(Question),
          useValue: questionRepository,
        },
        {
          provide: getRepositoryToken(Session),
          useValue: sessionRepository,
        },
        {
          provide: getRepositoryToken(TestResult),
          useValue: testResultRepository,
        },
        {
          provide: GraderService,
          useValue: graderService,
        },
      ],
    }).compile();

    service = module.get<SubmissionsService>(SubmissionsService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Service Initialization
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Service Initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Submit Answer
  // ═══════════════════════════════════════════════════════════════════════════
  describe('submit', () => {
    const submitDto = {
      questionId: 'question-123',
      sessionId: 'session-123',
      code: 'def solution():\n    return [0, 1]',
      language: SupportedLanguage.PYTHON,
    };

    /**
     * Test: Submit code answer to coding question
     * Expected: submission graded and saved with PASSED status
     */
    it('should submit code answer successfully', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(mockQuestion);
      sessionRepository.findOne!.mockResolvedValue(mockActiveSession);
      submissionRepository.find!.mockResolvedValue([]); // No previous submissions
      
      graderService.grade.mockResolvedValue({
        status: 'PASSED',
        score: 20,
        maxScore: 20,
        executionTime: 0.05,
        memoryUsed: 256,
        testResults: [
          { testCaseId: 'tc-1', passed: true, input: '1', expectedOutput: '2', actualOutput: '2' },
          { testCaseId: 'tc-2', passed: true, input: '5', expectedOutput: '10', actualOutput: '10' },
        ],
      });

      const savedSubmission = createMockSubmission({
        id: 'submission-123',
        questionId: 'question-123',
        sessionId: 'session-123',
        status: MockSubmissionStatus.PASSED,
        score: 20,
        maxScore: 20,
      });

      submissionRepository.create!.mockReturnValue(savedSubmission);
      submissionRepository.save!.mockResolvedValue(savedSubmission);
      testResultRepository.create!.mockImplementation((tr) => tr);
      testResultRepository.save!.mockResolvedValue([]);
      submissionRepository.findOne!.mockResolvedValue({
        ...savedSubmission,
        testResults: [],
      });

      // Act
      const result = await service.submit(submitDto, 'user-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.status).toBe(MockSubmissionStatus.PASSED);
      expect(graderService.grade).toHaveBeenCalledWith(
        mockQuestion,
        submitDto.code,
        undefined,
      );
    });

    /**
     * Test: Submit MCQ answer with correct option
     * Expected: submission graded and saved with PASSED status
     */
    it('should submit MCQ answer successfully', async () => {
      // Arrange
      const mcqSubmitDto = {
        questionId: 'mcq-question-123',
        sessionId: 'session-123',
        selectedOptionId: 'opt-1',
      };

      questionRepository.findOne!.mockResolvedValue(mockMCQQuestion);
      sessionRepository.findOne!.mockResolvedValue(mockActiveSession);
      submissionRepository.find!.mockResolvedValue([]);
      
      graderService.grade.mockResolvedValue({
        status: 'PASSED',
        score: 5,
        maxScore: 5,
        testResults: [],
      });

      const savedSubmission = createMockSubmission({
        id: 'submission-456',
        status: MockSubmissionStatus.PASSED,
        score: 5,
        maxScore: 5,
      });

      submissionRepository.create!.mockReturnValue(savedSubmission);
      submissionRepository.save!.mockResolvedValue(savedSubmission);
      submissionRepository.findOne!.mockResolvedValue(savedSubmission);

      // Act
      const result = await service.submit(mcqSubmitDto, 'user-123');

      // Assert
      expect(result.status).toBe(MockSubmissionStatus.PASSED);
      expect(graderService.grade).toHaveBeenCalledWith(
        mockMCQQuestion,
        undefined,
        'opt-1',
      );
    });

    /**
     * Test: Submit to non-existent question
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when question not found', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.submit(submitDto, 'user-123')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.submit(submitDto, 'user-123')).rejects.toThrow(
        'Question not found',
      );
    });

    /**
     * Test: Submit to non-existent session
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when session not found', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(mockQuestion);
      sessionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.submit(submitDto, 'user-123')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.submit(submitDto, 'user-123')).rejects.toThrow(
        'Session not found',
      );
    });

    /**
     * Test: Submit to closed/inactive session
     * Expected: BadRequestException thrown
     */
    it('should throw BadRequestException when session is not active', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(mockQuestion);
      sessionRepository.findOne!.mockResolvedValue(mockClosedSession);

      // Act & Assert
      await expect(service.submit(submitDto, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.submit(submitDto, 'user-123')).rejects.toThrow(
        'Session is not active',
      );
    });

    /**
     * Test: Submit when user has exceeded max attempts
     * Expected: BadRequestException thrown
     */
    it('should throw BadRequestException when max attempts reached', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(mockQuestion);
      sessionRepository.findOne!.mockResolvedValue({
        ...mockActiveSession,
        maxAttempts: 2,
      });
      
      // User has already made 2 submissions
      const previousSubmissions = [
        createMockSubmission({ attemptNumber: 1 }),
        createMockSubmission({ attemptNumber: 2 }),
      ];
      submissionRepository.find!.mockResolvedValue(previousSubmissions);

      // Act & Assert
      await expect(service.submit(submitDto, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.submit(submitDto, 'user-123')).rejects.toThrow(
        'Maximum attempts reached',
      );
    });

    /**
     * Test: Attempt number increments with each submission
     * Expected: attemptNumber = previous attempts + 1
     */
    it('should increment attempt number correctly', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(mockQuestion);
      sessionRepository.findOne!.mockResolvedValue(mockActiveSession);
      
      // User has made 1 previous submission
      submissionRepository.find!.mockResolvedValue([
        createMockSubmission({ attemptNumber: 1 }),
      ]);
      
      graderService.grade.mockResolvedValue({
        status: 'PASSED',
        score: 20,
        maxScore: 20,
        testResults: [],
      });

      const savedSubmission = createMockSubmission({
        id: 'new-sub',
        attemptNumber: 2,
        questionId: 'question-123',
        sessionId: 'session-123',
      });

      submissionRepository.create!.mockReturnValue(savedSubmission);
      submissionRepository.save!.mockResolvedValue(savedSubmission);
      submissionRepository.findOne!.mockResolvedValue(savedSubmission);

      // Act
      await service.submit(submitDto, 'user-123');

      // Assert
      expect(submissionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          attemptNumber: 2,
        }),
      );
    });

    /**
     * Test: Test results saved for coding submissions
     * Expected: TestResult entities created for each test case
     */
    it('should save test results for coding submissions', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(mockQuestion);
      sessionRepository.findOne!.mockResolvedValue(mockActiveSession);
      submissionRepository.find!.mockResolvedValue([]);
      
      const testResults = [
        { testCaseId: 'tc-1', passed: true, input: '1', expectedOutput: '2', actualOutput: '2', executionTime: 0.01, memoryUsed: 128 },
        { testCaseId: 'tc-2', passed: false, input: '5', expectedOutput: '10', actualOutput: '8', executionTime: 0.02, memoryUsed: 256, error: 'Wrong answer' },
      ];
      
      graderService.grade.mockResolvedValue({
        status: 'FAILED',
        score: 10,
        maxScore: 20,
        testResults,
      });

      const savedSubmission = createMockSubmission({ id: 'submission-123' });
      submissionRepository.create!.mockReturnValue(savedSubmission);
      submissionRepository.save!.mockResolvedValue(savedSubmission);
      testResultRepository.create!.mockImplementation((tr) => tr);
      testResultRepository.save!.mockResolvedValue([]);
      submissionRepository.findOne!.mockResolvedValue(savedSubmission);

      // Act
      await service.submit(submitDto, 'user-123');

      // Assert
      expect(testResultRepository.create).toHaveBeenCalledTimes(2);
      expect(testResultRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Session with unlimited attempts (maxAttempts = null)
     * Expected: submission accepted regardless of attempt count
     */
    it('should handle session with no max attempts limit', async () => {
      // Arrange
      const unlimitedSession = {
        ...mockActiveSession,
        maxAttempts: null, // No limit
      };

      questionRepository.findOne!.mockResolvedValue(mockQuestion);
      sessionRepository.findOne!.mockResolvedValue(unlimitedSession);
      submissionRepository.find!.mockResolvedValue([
        createMockSubmission({}),
        createMockSubmission({}),
        createMockSubmission({}),
        createMockSubmission({}),
        createMockSubmission({}), // 5 previous attempts
      ]);
      
      graderService.grade.mockResolvedValue({
        status: 'PASSED',
        score: 20,
        maxScore: 20,
        testResults: [],
      });

      const savedSubmission = createMockSubmission({});
      submissionRepository.create!.mockReturnValue(savedSubmission);
      submissionRepository.save!.mockResolvedValue(savedSubmission);
      submissionRepository.findOne!.mockResolvedValue(savedSubmission);

      // Act - Should not throw even with many attempts
      const result = await service.submit(submitDto, 'user-123');

      // Assert
      expect(result).toBeDefined();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find All Submissions
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findAll', () => {
    /**
     * Test: Get all submissions without filters
     * Expected: returns all submissions
     */
    it('should return all submissions without filters', async () => {
      // Arrange
      const submissions = [
        createMockSubmission({ id: 'sub-1' }),
        createMockSubmission({ id: 'sub-2' }),
      ];
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(submissions),
      };
      submissionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toHaveLength(2);
    });

    /**
     * Test: Filter submissions by session
     * Expected: query includes sessionId filter
     */
    it('should filter by sessionId', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      submissionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      await service.findAll('session-123');

      // Assert
      expect(queryBuilder.where).toHaveBeenCalledWith(
        'submission.sessionId = :sessionId',
        { sessionId: 'session-123' },
      );
    });

    /**
     * Test: Filter submissions by question
     * Expected: query includes questionId filter
     */
    it('should filter by questionId', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      submissionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      await service.findAll(undefined, 'question-123');

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'submission.questionId = :questionId',
        { questionId: 'question-123' },
      );
    });

    /**
     * Test: Filter submissions by user
     * Expected: query includes userId filter
     */
    it('should filter by userId', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      submissionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      await service.findAll(undefined, undefined, 'user-123');

      // Assert
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'submission.userId = :userId',
        { userId: 'user-123' },
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find One Submission
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findOne', () => {
    /**
     * Test: Get submission by ID
     * Expected: returns submission with all relations loaded
     */
    it('should return submission with all relations', async () => {
      // Arrange
      const submissionWithRelations = {
        ...createMockSubmission({ id: 'submission-123' }),
        question: mockQuestion,
        session: mockActiveSession,
        testResults: [],
      };
      submissionRepository.findOne!.mockResolvedValue(submissionWithRelations);

      // Act
      const result = await service.findOne('submission-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('submission-123');
      expect(submissionRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'submission-123' },
        relations: [
          'question',
          'session',
          'user',
          'testResults',
          'testResults.testCase',
        ],
      });
    });

    /**
     * Test: Get non-existent submission
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when submission not found', async () => {
      // Arrange
      submissionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('nonexistent')).rejects.toThrow(
        'Submission with ID nonexistent not found',
      );
    });
  });
});
