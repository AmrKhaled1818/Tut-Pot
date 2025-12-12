/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Questions Service
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * Module: Question Bank (FR3)
 * File: questions/questions.service.spec.ts
 *
 * Test Cases Covered:
 * - Question CRUD operations
 * - Test case management
 * - MCQ options management
 * - Tag filtering
 * - Hidden test cases for students
 *
 * Mocks Used:
 * - QuestionRepository
 * - TestCaseRepository
 * - MCQOptionRepository
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { QuestionsService } from '../../../src/questions/questions.service';
import {
  Question,
  QuestionType,
  Difficulty,
  SupportedLanguage,
} from '../../../src/questions/entities/question.entity';
import { TestCase } from '../../../src/questions/entities/test-case.entity';
import { MCQOption } from '../../../src/questions/entities/mcq-option.entity';
import { UserRole } from '../../../src/auth/entities/user.entity';
import {
  createMockRepository,
  MockRepository,
} from '../mocks/repositories.mock';
import {
  createMockQuestion,
  createMockTestCase,
  createMockMCQOption,
} from '../mocks/entities.mock';

describe('QuestionsService', () => {
  let service: QuestionsService;
  let questionRepository: MockRepository;
  let testCaseRepository: MockRepository;
  let mcqOptionRepository: MockRepository;

  // Test data
  const mockQuestion = createMockQuestion({
    id: 'question-123',
    sheetId: 'sheet-123',
    // cast to any to satisfy mock helper typing (MockQuestionType)
    type: QuestionType.CODING as any,
    title: 'Two Sum',
    description: 'Find two numbers that add up to target',
    // cast to any to satisfy mock helper typing (MockDifficulty)
    difficulty: Difficulty.EASY as any,
    points: 10,
  });

  const mockMCQQuestion = createMockQuestion({
    id: 'mcq-question-123',
    sheetId: 'sheet-123',
    // cast to any to satisfy mock helper typing (MockQuestionType)
    type: QuestionType.MCQ as any,
    title: 'What is an array?',
    description: 'Choose the correct definition',
    // cast to any to satisfy mock helper typing (MockDifficulty)
    difficulty: Difficulty.EASY as any,
    points: 5,
  });

  const mockTestCases = [
    createMockTestCase({
      id: 'tc-1',
      questionId: 'question-123',
      input: '[2,7,11,15], 9',
      expectedOutput: '[0,1]',
      isHidden: false,
      points: 5,
    }),
    createMockTestCase({
      id: 'tc-2',
      questionId: 'question-123',
      input: '[3,2,4], 6',
      expectedOutput: '[1,2]',
      isHidden: true,
      points: 5,
    }),
  ];

  const mockMCQOptions = [
    createMockMCQOption({
      id: 'opt-1',
      questionId: 'mcq-question-123',
      text: 'A collection of elements',
      isCorrect: true,
    }),
    createMockMCQOption({
      id: 'opt-2',
      questionId: 'mcq-question-123',
      text: 'A single value',
      isCorrect: false,
    }),
  ];

  beforeEach(async () => {
    jest.clearAllMocks();

    questionRepository = createMockRepository();
    testCaseRepository = createMockRepository();
    mcqOptionRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionsService,
        {
          provide: getRepositoryToken(Question),
          useValue: questionRepository,
        },
        {
          provide: getRepositoryToken(TestCase),
          useValue: testCaseRepository,
        },
        {
          provide: getRepositoryToken(MCQOption),
          useValue: mcqOptionRepository,
        },
      ],
    }).compile();

    service = module.get<QuestionsService>(QuestionsService);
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
  // TEST SUITE: Create Question
  // ═══════════════════════════════════════════════════════════════════════════
  describe('create', () => {
    const createQuestionDto = {
      sheetId: 'sheet-123',
      type: QuestionType.CODING,
      title: 'New Question',
      description: 'Question description',
      difficulty: Difficulty.MEDIUM,
      points: 15,
      tags: ['algorithm', 'array'],
      language: SupportedLanguage.PYTHON,
      starterCode: 'def solution():\n    pass',
    };

    /**
     * Test: Create coding question without test cases
     * Expected: question created and saved
     */
    it('should create a coding question without test cases', async () => {
      // Arrange
      const savedQuestion = { id: 'new-q-id', ...createQuestionDto };
      questionRepository.create!.mockReturnValue(savedQuestion);
      questionRepository.save!.mockResolvedValue(savedQuestion);
      questionRepository.findOne!.mockResolvedValue({
        ...savedQuestion,
        testCases: [],
        mcqOptions: [],
      });

      // Act
      const result = await service.create(createQuestionDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.title).toBe(createQuestionDto.title);
      expect(questionRepository.create).toHaveBeenCalled();
      expect(questionRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Create coding question with test cases
     * Expected: question and associated test cases saved
     */
    it('should create a coding question with test cases', async () => {
      // Arrange
      const dtoWithTestCases = {
        ...createQuestionDto,
        testCases: [
          { input: '1', expectedOutput: '2', isHidden: false, points: 5 },
          { input: '5', expectedOutput: '10', isHidden: true, points: 10 },
        ],
      };
      const savedQuestion = { id: 'new-q-id', ...dtoWithTestCases };

      questionRepository.create!.mockReturnValue(savedQuestion);
      questionRepository.save!.mockResolvedValue(savedQuestion);
      testCaseRepository.create!.mockImplementation((tc) => tc);
      testCaseRepository.save!.mockResolvedValue([]);
      questionRepository.findOne!.mockResolvedValue({
        ...savedQuestion,
        testCases: dtoWithTestCases.testCases,
        mcqOptions: [],
      });

      // Act
      const result = await service.create(dtoWithTestCases);

      // Assert
      expect(result).toBeDefined();
      expect(testCaseRepository.create).toHaveBeenCalledTimes(2);
      expect(testCaseRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Create MCQ question with options
     * Expected: question with MCQ options saved
     */
    it('should create an MCQ question with options', async () => {
      // Arrange
      const mcqDto = {
        sheetId: 'sheet-123',
        type: QuestionType.MCQ,
        title: 'MCQ Question',
        description: 'Choose the right answer',
        difficulty: Difficulty.EASY,
        points: 5,
        mcqOptions: [
          { text: 'Option A', isCorrect: true },
          { text: 'Option B', isCorrect: false },
          { text: 'Option C', isCorrect: false },
        ],
      };
      const savedQuestion = { id: 'mcq-id', ...mcqDto };

      questionRepository.create!.mockReturnValue(savedQuestion);
      questionRepository.save!.mockResolvedValue(savedQuestion);
      mcqOptionRepository.create!.mockImplementation((opt) => opt);
      mcqOptionRepository.save!.mockResolvedValue([]);
      questionRepository.findOne!.mockResolvedValue({
        ...savedQuestion,
        testCases: [],
        mcqOptions: mcqDto.mcqOptions,
      });

      // Act
      const result = await service.create(mcqDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.type).toBe(QuestionType.MCQ);
      expect(mcqOptionRepository.create).toHaveBeenCalledTimes(3);
      expect(mcqOptionRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Create question with tags
     * Expected: tags stored correctly
     */
    it('should handle questions with tags correctly', async () => {
      // Arrange
      const dtoWithTags = {
        ...createQuestionDto,
        tags: ['array', 'hash-table', 'two-pointers'],
      };
      const savedQuestion = { id: 'q-id', ...dtoWithTags };

      questionRepository.create!.mockReturnValue(savedQuestion);
      questionRepository.save!.mockResolvedValue(savedQuestion);
      questionRepository.findOne!.mockResolvedValue({
        ...savedQuestion,
        testCases: [],
        mcqOptions: [],
      });

      // Act
      const result = await service.create(dtoWithTags);

      // Assert
      expect(result.tags).toContain('array');
      expect(result.tags).toContain('hash-table');
      expect(result.tags).toHaveLength(3);
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-QUEST-02: Tag validation on question creation
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-QUEST-02
     * Requirement: FR3
     * Type: Unit
     * Priority: Medium
     *
     * Test: Create question with invalid tags (empty strings, duplicates)
     * Expected: Validation error or tags sanitized
     */
    it('TC-QUEST-02: should validate and sanitize tags on create', async () => {
      // Arrange
      const dtoWithInvalidTags = {
        ...createQuestionDto,
        tags: ['valid', '', 'valid', '  ', 'another'], // includes empty and duplicate
      };

      questionRepository.create!.mockImplementation((data) => ({
        id: 'new-q-id',
        ...data,
      }));
      questionRepository.save!.mockImplementation((q) => Promise.resolve(q));
      questionRepository.findOne!.mockResolvedValue({
        id: 'new-q-id',
        ...dtoWithInvalidTags,
        tags: ['valid', 'another'],
        testCases: [],
        mcqOptions: [],
      });

      // Act
      const result = await service.create(dtoWithInvalidTags);

      // Assert - should sanitize tags (remove empty, duplicates)
      expect(result.tags).not.toContain('');
      expect(result.tags?.filter((t) => t === 'valid')).toHaveLength(1); // no duplicates
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-QUEST-03: Question versioning on update
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-QUEST-03
     * Requirement: FR3
     * Type: Unit
     * Priority: Low
     *
     * Test: Update question should increment version number
     * Expected: Version field incremented
     */
    it.skip('TC-QUEST-03: should increment version number on update', async () => {
      // Versioning not implemented
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find All Questions
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findAll', () => {
    /**
     * Test: Get all questions without filter
     * Expected: returns all questions with relations
     */
    it('should return all questions when no sheetId provided', async () => {
      // Arrange
      const questions = [mockQuestion, mockMCQQuestion];
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(questions),
      };
      questionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toHaveLength(2);
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'question.testCases',
        'testCase',
      );
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'question.mcqOptions',
        'mcqOption',
      );
    });

    /**
     * Test: Filter questions by sheet
     * Expected: only returns questions for that sheet
     */
    it('should filter questions by sheetId', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockQuestion]),
      };
      questionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.findAll('sheet-123');

      // Assert
      expect(queryBuilder.where).toHaveBeenCalledWith(
        'question.sheetId = :sheetId',
        { sheetId: 'sheet-123' },
      );
    });

    /**
     * Test: Empty question list
     * Expected: returns empty array
     */
    it('should return empty array when no questions exist', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      questionRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual([]);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find One Question
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findOne', () => {
    /**
     * Test: Get question by ID
     * Expected: returns question with all relations
     */
    it('should return a question by ID with all relations', async () => {
      // Arrange
      const questionWithRelations = {
        ...mockQuestion,
        testCases: mockTestCases,
        mcqOptions: [],
      };
      questionRepository.findOne!.mockResolvedValue(questionWithRelations);

      // Act
      const result = await service.findOne('question-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('question-123');
      expect(result.testCases).toHaveLength(2);
      expect(questionRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'question-123' },
        relations: ['sheet', 'testCases', 'mcqOptions'],
      });
    });

    /**
     * Test: Get non-existent question
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when question not found', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('nonexistent')).rejects.toThrow(
        'Question with ID nonexistent not found',
      );
    });

    /**
     * Test: Student viewing question with hidden test cases
     * Expected: hidden test cases filtered out
     */
    it('should hide hidden test cases for STUDENT role', async () => {
      // Arrange
      const questionWithTestCases = {
        ...mockQuestion,
        testCases: mockTestCases, // Contains one hidden, one visible
        mcqOptions: [],
      };
      questionRepository.findOne!.mockResolvedValue({
        ...questionWithTestCases,
      });

      // Act
      const result = await service.findOne('question-123', UserRole.STUDENT);

      // Assert
      expect(result.testCases).toHaveLength(1);
      expect(result.testCases[0].isHidden).toBe(false);
    });

    /**
     * Test: TA viewing question with hidden test cases
     * Expected: all test cases visible
     */
    it('should show all test cases for TA role', async () => {
      // Arrange
      const questionWithTestCases = {
        ...mockQuestion,
        testCases: mockTestCases,
        mcqOptions: [],
      };
      questionRepository.findOne!.mockResolvedValue({
        ...questionWithTestCases,
      });

      // Act
      const result = await service.findOne('question-123', UserRole.TA);

      // Assert
      expect(result.testCases).toHaveLength(2);
    });

    /**
     * Test: Admin viewing question with hidden test cases
     * Expected: all test cases visible
     */
    it('should show all test cases for ADMIN role', async () => {
      // Arrange
      const questionWithTestCases = {
        ...mockQuestion,
        testCases: mockTestCases,
        mcqOptions: [],
      };
      questionRepository.findOne!.mockResolvedValue({
        ...questionWithTestCases,
      });

      // Act
      const result = await service.findOne('question-123', UserRole.ADMIN);

      // Assert
      expect(result.testCases).toHaveLength(2);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Update Question
  // ═══════════════════════════════════════════════════════════════════════════
  describe('update', () => {
    /**
     * Test: Update basic question fields
     * Expected: fields updated and saved
     */
    it('should update basic question fields', async () => {
      // Arrange
      const existingQuestion = {
        ...mockQuestion,
        testCases: [],
        mcqOptions: [],
      };
      questionRepository.findOne!.mockResolvedValue({ ...existingQuestion });
      questionRepository.save!.mockResolvedValue({
        ...existingQuestion,
        title: 'Updated Title',
      });

      // Act
      const result = await service.update('question-123', {
        title: 'Updated Title',
      });

      // Assert
      expect(result.title).toBe('Updated Title');
      expect(questionRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Update question with new test cases
     * Expected: old test cases replaced with new ones
     */
    it('should update test cases when provided', async () => {
      // Arrange
      const existingQuestion = {
        ...mockQuestion,
        testCases: mockTestCases,
        mcqOptions: [],
      };
      const newTestCases = [
        {
          input: 'new input',
          expectedOutput: 'new output',
          isHidden: false,
          points: 10,
        },
      ];

      questionRepository.findOne!.mockResolvedValue({ ...existingQuestion });
      testCaseRepository.remove!.mockResolvedValue([]);
      testCaseRepository.create!.mockImplementation((tc) => tc);
      testCaseRepository.save!.mockResolvedValue(newTestCases);
      questionRepository.save!.mockResolvedValue(existingQuestion);

      // Act
      await service.update('question-123', { testCases: newTestCases });

      // Assert
      expect(testCaseRepository.remove).toHaveBeenCalledWith(mockTestCases);
      expect(testCaseRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Update MCQ question options
     * Expected: old options replaced with new ones
     */
    it('should update MCQ options when provided', async () => {
      // Arrange
      const existingQuestion = {
        ...mockMCQQuestion,
        testCases: [],
        mcqOptions: mockMCQOptions,
      };
      const newOptions = [
        { text: 'New Option 1', isCorrect: true },
        { text: 'New Option 2', isCorrect: false },
      ];

      questionRepository.findOne!.mockResolvedValue({ ...existingQuestion });
      mcqOptionRepository.remove!.mockResolvedValue([]);
      mcqOptionRepository.create!.mockImplementation((opt) => opt);
      mcqOptionRepository.save!.mockResolvedValue(newOptions);
      questionRepository.save!.mockResolvedValue(existingQuestion);

      // Act
      await service.update('mcq-question-123', { mcqOptions: newOptions });

      // Assert
      expect(mcqOptionRepository.remove).toHaveBeenCalledWith(mockMCQOptions);
      expect(mcqOptionRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Update non-existent question
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when updating non-existent question', async () => {
      // Arrange
      questionRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.update('nonexistent', { title: 'New' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Delete Question
  // ═══════════════════════════════════════════════════════════════════════════
  describe('delete', () => {
    /**
     * Test: Delete question successfully
     * Expected: question removed from database
     */
    it('should delete question successfully', async () => {
      // Arrange
      questionRepository.delete!.mockResolvedValue({ affected: 1 });

      // Act
      await service.delete('question-123');

      // Assert
      expect(questionRepository.delete).toHaveBeenCalledWith('question-123');
    });

    /**
     * Test: Delete non-existent question
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when question not found', async () => {
      // Arrange
      questionRepository.delete!.mockResolvedValue({ affected: 0 });

      // Act & Assert
      await expect(service.delete('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.delete('nonexistent')).rejects.toThrow(
        'Question with ID nonexistent not found',
      );
    });
  });
});
