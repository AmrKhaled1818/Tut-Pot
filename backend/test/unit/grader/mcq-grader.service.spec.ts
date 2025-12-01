/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - MCQ Grader Service
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Grader (FR4)
 * File: grader/mcq-grader.service.spec.ts
 * 
 * Test Cases Covered:
 * - Correct answer grading
 * - Incorrect answer grading
 * - Edge cases (no options, multiple correct, etc.)
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';

import { MCQGraderService } from '../../../src/submissions/grader/mcq-grader.service';
import { createMockMCQOption } from '../mocks/entities.mock';

describe('MCQGraderService', () => {
  let service: MCQGraderService;

  const mockOptions = [
    createMockMCQOption({ id: 'opt-1', text: 'Correct Answer', isCorrect: true }),
    createMockMCQOption({ id: 'opt-2', text: 'Wrong Answer 1', isCorrect: false }),
    createMockMCQOption({ id: 'opt-3', text: 'Wrong Answer 2', isCorrect: false }),
    createMockMCQOption({ id: 'opt-4', text: 'Wrong Answer 3', isCorrect: false }),
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MCQGraderService],
    }).compile();

    service = module.get<MCQGraderService>(MCQGraderService);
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
  // TEST SUITE: Correct Answer Grading
  // ═══════════════════════════════════════════════════════════════════════════
  describe('grade - Correct Answers', () => {
    it('should return passed=true when correct option is selected', () => {
      // Act
      const result = service.grade('opt-1', mockOptions as any);

      // Assert
      expect(result.passed).toBe(true);
      expect(result.score).toBe(1);
      expect(result.maxScore).toBe(1);
    });

    it('should return full score for correct answer', () => {
      // Act
      const result = service.grade('opt-1', mockOptions as any);

      // Assert
      expect(result.score).toBe(result.maxScore);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Incorrect Answer Grading
  // ═══════════════════════════════════════════════════════════════════════════
  describe('grade - Incorrect Answers', () => {
    it('should return passed=false when wrong option is selected', () => {
      // Act
      const result = service.grade('opt-2', mockOptions as any);

      // Assert
      expect(result.passed).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should return zero score for all wrong options', () => {
      // Test all wrong options
      const wrongOptions = ['opt-2', 'opt-3', 'opt-4'];
      
      wrongOptions.forEach((optionId) => {
        const result = service.grade(optionId, mockOptions as any);
        expect(result.passed).toBe(false);
        expect(result.score).toBe(0);
      });
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Edge Cases
  // ═══════════════════════════════════════════════════════════════════════════
  describe('grade - Edge Cases', () => {
    it('should return passed=false when option ID is not found', () => {
      // Act
      const result = service.grade('nonexistent-option', mockOptions as any);

      // Assert
      expect(result.passed).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should handle empty options array', () => {
      // Act
      const result = service.grade('any-id', []);

      // Assert
      expect(result.passed).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should handle options where none are correct', () => {
      // Arrange
      const allWrongOptions = [
        createMockMCQOption({ id: 'opt-1', isCorrect: false }),
        createMockMCQOption({ id: 'opt-2', isCorrect: false }),
      ];

      // Act
      const result = service.grade('opt-1', allWrongOptions as any);

      // Assert
      expect(result.passed).toBe(false);
    });

    it('should correctly identify correct option among many', () => {
      // Arrange
      const manyOptions = [
        createMockMCQOption({ id: 'opt-1', isCorrect: false }),
        createMockMCQOption({ id: 'opt-2', isCorrect: false }),
        createMockMCQOption({ id: 'opt-3', isCorrect: false }),
        createMockMCQOption({ id: 'opt-4', isCorrect: true }), // Correct is last
        createMockMCQOption({ id: 'opt-5', isCorrect: false }),
      ];

      // Act
      const result = service.grade('opt-4', manyOptions as any);

      // Assert
      expect(result.passed).toBe(true);
    });

    it('should handle single option (trivial case)', () => {
      // Arrange
      const singleOption = [
        createMockMCQOption({ id: 'only-option', isCorrect: true }),
      ];

      // Act
      const result = service.grade('only-option', singleOption as any);

      // Assert
      expect(result.passed).toBe(true);
      expect(result.score).toBe(1);
    });

    it('should return maxScore of 1 consistently', () => {
      // The MCQ grader always returns maxScore of 1
      const results = [
        service.grade('opt-1', mockOptions as any),
        service.grade('opt-2', mockOptions as any),
        service.grade('nonexistent', mockOptions as any),
      ];

      results.forEach((result) => {
        expect(result.maxScore).toBe(1);
      });
    });
  });
});
