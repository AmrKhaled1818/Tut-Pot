/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Grader Service
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Grader (FR4)
 * File: grader/grader.service.spec.ts
 * 
 * Test Cases Covered:
 * - TC-GRADE-03: Detect runtime error
 * - TC-GRADE-04: Detect infinite loop via timeout
 * - TC-GRADE-05: Partial credit scoring
 * - Code grading with test cases
 * - MCQ grading
 * - Pass/Fail determination
 * - Execution metrics
 * 
 * Mocks Used:
 * - MCQGraderService
 * - MockCodeRunnerService
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';

import { GraderService } from '../../../src/submissions/grader/grader.service';
import { MCQGraderService } from '../../../src/submissions/grader/mcq-grader.service';
import { MockCodeRunnerService } from '../../../src/submissions/grader/code-runner/mock-code-runner.service';
import { createMockQuestion, createMockTestCase, createMockMCQOption, MockQuestionType } from '../mocks/entities.mock';
import { createMockMCQGraderService, createMockCodeRunnerService } from '../mocks/services.mock';

describe('GraderService', () => {
  let service: GraderService;
  let mcqGrader: ReturnType<typeof createMockMCQGraderService>;
  let codeRunner: ReturnType<typeof createMockCodeRunnerService>;

  // Test data
  const codingQuestion = {
    ...createMockQuestion({
      id: 'coding-q-1',
      type: MockQuestionType.CODING,
      title: 'Two Sum',
      points: 20,
    }),
    testCases: [
      createMockTestCase({
        id: 'tc-1',
        input: '[2,7,11,15], 9',
        expectedOutput: '[0,1]',
        isHidden: false,
        points: 10,
      }),
      createMockTestCase({
        id: 'tc-2',
        input: '[3,2,4], 6',
        expectedOutput: '[1,2]',
        isHidden: true,
        points: 10,
      }),
    ],
    mcqOptions: [],
  };

  const mcqQuestion = {
    ...createMockQuestion({
      id: 'mcq-q-1',
      type: MockQuestionType.MCQ,
      title: 'What is an array?',
      points: 5,
    }),
    testCases: [],
    mcqOptions: [
      createMockMCQOption({ id: 'opt-1', text: 'A collection of elements', isCorrect: true }),
      createMockMCQOption({ id: 'opt-2', text: 'A single value', isCorrect: false }),
      createMockMCQOption({ id: 'opt-3', text: 'A function', isCorrect: false }),
    ],
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mcqGrader = createMockMCQGraderService();
    codeRunner = createMockCodeRunnerService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GraderService,
        {
          provide: MCQGraderService,
          useValue: mcqGrader,
        },
        {
          provide: MockCodeRunnerService,
          useValue: codeRunner,
        },
      ],
    }).compile();

    service = module.get<GraderService>(GraderService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Service Initialization
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Service Initialization', () => {
    /**
     * Test: Service construction
     * Expected: GraderService instance is defined
     */
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Coding Question Grading
  // ═══════════════════════════════════════════════════════════════════════════
  describe('grade - Coding Questions', () => {
    /**
     * Test: All test cases pass
     * Expected: status=PASSED, score=maxScore, all testResults.passed=true
     */
    it('should grade coding question with all tests passing', async () => {
      // Arrange
      codeRunner.executeCode.mockResolvedValue({
        passed: true,
        actualOutput: 'expected output',
        executionTime: 0.05,
        memoryUsed: 256,
        error: undefined,
      });

      const code = 'def two_sum(nums, target):\n    return [0, 1]';

      // Act
      const result = await service.grade(codingQuestion as any, code);

      // Assert
      expect(result.status).toBe('PASSED');
      expect(result.score).toBe(20); // 10 + 10 points
      expect(result.maxScore).toBe(20);
      expect(result.testResults).toHaveLength(2);
      expect(result.testResults.every((tr) => tr.passed)).toBe(true);
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-GRADE-05: Partial credit scoring
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-GRADE-05
     * Requirement: FR4
     * Type: Unit
     * Priority: High
     * 
     * Test: Some tests pass, some fail
     * Expected: score reflects percentage of passed test points
     */
    it('TC-GRADE-05: should calculate partial credit when some tests fail', async () => {
      // Arrange
      // First test passes, second fails
      codeRunner.executeCode
        .mockResolvedValueOnce({
          passed: true,
          actualOutput: '[0,1]',
          executionTime: 0.05,
          memoryUsed: 256,
          error: undefined,
        })
        .mockResolvedValueOnce({
          passed: false,
          actualOutput: 'wrong output',
          executionTime: 0.05,
          memoryUsed: 256,
          error: 'Test case failed',
        });

      const code = 'def two_sum(nums, target):\n    return [0, 1]';

      // Act
      const result = await service.grade(codingQuestion as any, code);

      // Assert
      expect(result.status).toBe('FAILED');
      expect(result.score).toBe(10); // Only first test passed
      expect(result.maxScore).toBe(20);
      expect(result.testResults[0].passed).toBe(true);
      expect(result.testResults[1].passed).toBe(false);
    });

    /**
     * Test: All test cases fail
     * Expected: status=FAILED, score=0
     */
    it('should return FAILED status when all tests fail', async () => {
      // Arrange
      codeRunner.executeCode.mockResolvedValue({
        passed: false,
        actualOutput: 'wrong output',
        executionTime: 0.05,
        memoryUsed: 256,
        error: 'Test case failed',
      });

      const code = 'def two_sum(nums, target):\n    return []';

      // Act
      const result = await service.grade(codingQuestion as any, code);

      // Assert
      expect(result.status).toBe('FAILED');
      expect(result.score).toBe(0);
      expect(result.testResults.every((tr) => !tr.passed)).toBe(true);
    });

    /**
     * Test: Execution metrics tracking
     * Expected: executionTime and memoryUsed reflect max values across test runs
     */
    it('should track execution time and memory', async () => {
      // Arrange
      codeRunner.executeCode
        .mockResolvedValueOnce({
          passed: true,
          actualOutput: '[0,1]',
          executionTime: 0.1,
          memoryUsed: 512,
          error: undefined,
        })
        .mockResolvedValueOnce({
          passed: true,
          actualOutput: '[1,2]',
          executionTime: 0.2,
          memoryUsed: 768,
          error: undefined,
        });

      const code = 'def two_sum(nums, target):\n    pass';

      // Act
      const result = await service.grade(codingQuestion as any, code);

      // Assert
      expect(result.executionTime).toBe(0.2); // Max of all test times
      expect(result.memoryUsed).toBe(768); // Max of all test memory
    });

    /**
     * Test: Test case details in result
     * Expected: each testResult includes testCaseId, input, expectedOutput, actualOutput
     */
    it('should include test case details in results', async () => {
      // Arrange
      codeRunner.executeCode.mockResolvedValue({
        passed: true,
        actualOutput: '[0,1]',
        executionTime: 0.05,
        memoryUsed: 256,
        error: undefined,
      });

      const code = 'def two_sum(nums, target):\n    pass';

      // Act
      const result = await service.grade(codingQuestion as any, code);

      // Assert
      expect(result.testResults[0]).toMatchObject({
        testCaseId: 'tc-1',
        passed: true,
        input: '[2,7,11,15], 9',
        expectedOutput: '[0,1]',
        actualOutput: '[0,1]',
      });
    });

    /**
     * Test: Questions with no test cases
     * Expected: status=PASSED, score=0, testResults is empty
     */
    it('should handle questions with no test cases', async () => {
      // Arrange
      const questionNoTests = {
        ...codingQuestion,
        testCases: [],
      };

      const code = 'def solution():\n    pass';

      // Act
      const result = await service.grade(questionNoTests as any, code);

      // Assert
      expect(result.status).toBe('PASSED'); // No tests = all pass
      expect(result.score).toBe(0);
      expect(result.testResults).toHaveLength(0);
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-GRADE-03: Detect runtime error
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-GRADE-03
     * Requirement: FR4
     * Type: Unit
     * Priority: High
     * 
     * Test: Code with syntax/runtime errors
     * Expected: status=FAILED, error message captured in testResults
     */
    it('TC-GRADE-03: should capture error messages from code execution', async () => {
      // Arrange
      codeRunner.executeCode.mockResolvedValue({
        passed: false,
        actualOutput: '',
        executionTime: 0.01,
        memoryUsed: 128,
        error: 'SyntaxError: invalid syntax',
      });

      const code = 'def two_sum(nums, target)\n    return'; // Missing colon

      // Act
      const result = await service.grade(codingQuestion as any, code);

      // Assert
      expect(result.status).toBe('FAILED');
      expect(result.testResults[0].error).toBe('SyntaxError: invalid syntax');
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-GRADE-04: Detect infinite loop via timeout
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-GRADE-04
     * Requirement: FR4
     * Type: Unit
     * Priority: High
     * 
     * Test: Code that causes timeout (infinite loop or long execution)
     * Expected: status=FAILED, error contains timeout message
     */
    it('TC-GRADE-04: should detect timeout from infinite loop or long execution', async () => {
      // Arrange
      codeRunner.executeCode.mockResolvedValue({
        passed: false,
        actualOutput: '',
        executionTime: 5.0, // Exceeded time limit
        memoryUsed: 128,
        error: 'Execution timed out after 5000ms',
      });

      const code = 'while True:\n    pass'; // Infinite loop

      // Act
      const result = await service.grade(codingQuestion as any, code);

      // Assert
      expect(result.status).toBe('FAILED');
      expect(result.testResults[0].error).toContain('timed out');
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: MCQ Grading
  // ═══════════════════════════════════════════════════════════════════════════
  describe('grade - MCQ Questions', () => {
    /**
     * Test: Correct MCQ answer
     * Expected: status=PASSED, score=maxScore
     */
    it('should grade correct MCQ answer as PASSED', async () => {
      // Arrange
      mcqGrader.grade.mockReturnValue({
        passed: true,
        score: 1,
        maxScore: 1,
      });

      // Act
      const result = await service.grade(mcqQuestion as any, undefined, 'opt-1');

      // Assert
      expect(result.status).toBe('PASSED');
      expect(result.score).toBe(5); // 1 * 5 (question points)
      expect(result.maxScore).toBe(5);
      expect(mcqGrader.grade).toHaveBeenCalledWith('opt-1', mcqQuestion.mcqOptions);
    });

    /**
     * Test: Incorrect MCQ answer
     * Expected: status=FAILED, score=0
     */
    it('should grade incorrect MCQ answer as FAILED', async () => {
      // Arrange
      mcqGrader.grade.mockReturnValue({
        passed: false,
        score: 0,
        maxScore: 1,
      });

      // Act
      const result = await service.grade(mcqQuestion as any, undefined, 'opt-2');

      // Assert
      expect(result.status).toBe('FAILED');
      expect(result.score).toBe(0);
      expect(result.maxScore).toBe(5);
    });

    /**
     * Test: MCQ has no test results
     * Expected: testResults array is empty for MCQ questions
     */
    it('should return empty test results for MCQ', async () => {
      // Arrange
      mcqGrader.grade.mockReturnValue({
        passed: true,
        score: 1,
        maxScore: 1,
      });

      // Act
      const result = await service.grade(mcqQuestion as any, undefined, 'opt-1');

      // Assert
      expect(result.testResults).toHaveLength(0);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Invalid Submissions
  // ═══════════════════════════════════════════════════════════════════════════
  describe('grade - Invalid Submissions', () => {
    /**
     * Test: Missing code for coding question
     * Expected: throws error 'Invalid submission: missing code or selected option'
     */
    it('should throw error when coding question has no code', async () => {
      // Act & Assert
      await expect(service.grade(codingQuestion as any, undefined)).rejects.toThrow(
        'Invalid submission: missing code or selected option',
      );
    });

    /**
     * Test: Missing selected option for MCQ
     * Expected: throws error 'Invalid submission: missing code or selected option'
     */
    it('should throw error when MCQ question has no selected option', async () => {
      // Act & Assert
      await expect(service.grade(mcqQuestion as any, 'some code')).rejects.toThrow(
        'Invalid submission: missing code or selected option',
      );
    });

    /**
     * Test: Both code and option missing
     * Expected: throws error 'Invalid submission: missing code or selected option'
     */
    it('should throw error when both code and option are missing', async () => {
      // Act & Assert
      await expect(service.grade(codingQuestion as any)).rejects.toThrow(
        'Invalid submission: missing code or selected option',
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Scoring Logic
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scoring Logic', () => {
    /**
     * Test: Weighted test case scoring
     * Expected: score = sum of passed test case points
     */
    it('should calculate score based on test case points', async () => {
      // Arrange
      const questionWithWeightedTests = {
        ...codingQuestion,
        testCases: [
          createMockTestCase({ id: 'tc-1', points: 5 }),
          createMockTestCase({ id: 'tc-2', points: 15 }),
          createMockTestCase({ id: 'tc-3', points: 30 }),
        ],
      };

      // Only first two pass
      codeRunner.executeCode
        .mockResolvedValueOnce({ passed: true, actualOutput: '', executionTime: 0, memoryUsed: 0 })
        .mockResolvedValueOnce({ passed: true, actualOutput: '', executionTime: 0, memoryUsed: 0 })
        .mockResolvedValueOnce({ passed: false, actualOutput: '', executionTime: 0, memoryUsed: 0, error: 'failed' });

      // Act
      const result = await service.grade(questionWithWeightedTests as any, 'code');

      // Assert
      expect(result.score).toBe(20); // 5 + 15
    });

    /**
     * Test: Zero-point test cases
     * Expected: zero-point tests don't affect score but still run
     */
    it('should handle zero-point test cases', async () => {
      // Arrange
      const questionWithZeroPoints = {
        ...codingQuestion,
        testCases: [
          createMockTestCase({ id: 'tc-1', points: 0 }),
          createMockTestCase({ id: 'tc-2', points: 10 }),
        ],
      };

      codeRunner.executeCode.mockResolvedValue({
        passed: true,
        actualOutput: '',
        executionTime: 0,
        memoryUsed: 0,
      });

      // Act
      const result = await service.grade(questionWithZeroPoints as any, 'code');

      // Assert
      expect(result.score).toBe(10);
    });
  });
});
