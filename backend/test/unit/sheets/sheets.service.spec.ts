/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Sheets Service
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Sheets (FR3)
 * File: sheets/sheets.service.spec.ts
 * 
 * Test Cases Covered:
 * - Sheet CRUD operations
 * - Sheet cloning functionality
 * - Question copying during clone
 * 
 * Mocks Used:
 * - SheetRepository
 * - QuestionRepository
 * - TestCaseRepository
 * - MCQOptionRepository
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { SheetsService } from '../../../src/sheets/sheets.service';
import { Sheet } from '../../../src/sheets/entities/sheet.entity';
import { Question } from '../../../src/questions/entities/question.entity';
import { TestCase } from '../../../src/questions/entities/test-case.entity';
import { MCQOption } from '../../../src/questions/entities/mcq-option.entity';
import { createMockRepository, MockRepository } from '../mocks/repositories.mock';
import { createMockSheet, createMockQuestion, createMockTestCase, createMockMCQOption } from '../mocks/entities.mock';
import { MockQuestionType, MockDifficulty } from '../mocks/entities.mock';

describe('SheetsService', () => {
  let service: SheetsService;
  let sheetRepository: MockRepository;
  let questionRepository: MockRepository;
  let testCaseRepository: MockRepository;
  let mcqOptionRepository: MockRepository;

  // Test data
  const mockSheet = createMockSheet({
    id: 'sheet-123',
    title: 'Practice Problems',
    description: 'Week 1 practice',
    courseId: 'course-123',
    isPublic: false,
  });

  const mockQuestions = [
    createMockQuestion({
      id: 'q-1',
      sheetId: 'sheet-123',
      title: 'Question 1',
      type: MockQuestionType.CODING as any,
    }),
    createMockQuestion({
      id: 'q-2',
      sheetId: 'sheet-123',
      title: 'Question 2',
      type: MockQuestionType.MCQ as any,
    }),
  ];

  const mockTestCases = [
    createMockTestCase({ id: 'tc-1', questionId: 'q-1' }),
    createMockTestCase({ id: 'tc-2', questionId: 'q-1', isHidden: true }),
  ];

  const mockMCQOptions = [
    createMockMCQOption({ id: 'opt-1', questionId: 'q-2', isCorrect: true }),
    createMockMCQOption({ id: 'opt-2', questionId: 'q-2', isCorrect: false }),
  ];

  beforeEach(async () => {
    jest.clearAllMocks();

    sheetRepository = createMockRepository();
    questionRepository = createMockRepository();
    testCaseRepository = createMockRepository();
    mcqOptionRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SheetsService,
        {
          provide: getRepositoryToken(Sheet),
          useValue: sheetRepository,
        },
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

    service = module.get<SheetsService>(SheetsService);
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
  // TEST SUITE: Create Sheet
  // ═══════════════════════════════════════════════════════════════════════════
  describe('create', () => {
    const createSheetDto = {
      title: 'New Sheet',
      description: 'A new practice sheet',
      courseId: 'course-123',
      isPublic: false,
    };

    /**
     * Test: Create sheet with basic fields
     * Expected: sheet created and saved
     */
    it('should create a sheet successfully', async () => {
      // Arrange
      const savedSheet = { id: 'new-sheet-id', ...createSheetDto };
      sheetRepository.create!.mockReturnValue(savedSheet);
      sheetRepository.save!.mockResolvedValue(savedSheet);

      // Act
      const result = await service.create(createSheetDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.title).toBe(createSheetDto.title);
      expect(result.courseId).toBe(createSheetDto.courseId);
      expect(sheetRepository.create).toHaveBeenCalledWith({
        ...createSheetDto,
        isPublic: false,
      });
      expect(sheetRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Default isPublic value
     * Expected: isPublic = false by default
     */
    it('should set isPublic to false by default', async () => {
      // Arrange
      const dtoWithoutPublic = {
        title: 'Private Sheet',
        description: 'Should be private',
        courseId: 'course-123',
      };
      const savedSheet = { id: 'sheet-id', ...dtoWithoutPublic, isPublic: false };
      
      sheetRepository.create!.mockReturnValue(savedSheet);
      sheetRepository.save!.mockResolvedValue(savedSheet);

      // Act
      const result = await service.create(dtoWithoutPublic);

      // Assert
      expect(result.isPublic).toBe(false);
      expect(sheetRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ isPublic: false }),
      );
    });

    /**
     * Test: Create public sheet
     * Expected: isPublic = true
     */
    it('should create a public sheet when specified', async () => {
      // Arrange
      const publicSheetDto = { ...createSheetDto, isPublic: true };
      const savedSheet = { id: 'public-sheet-id', ...publicSheetDto };
      
      sheetRepository.create!.mockReturnValue(savedSheet);
      sheetRepository.save!.mockResolvedValue(savedSheet);

      // Act
      const result = await service.create(publicSheetDto);

      // Assert
      expect(result.isPublic).toBe(true);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find All Sheets
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findAll', () => {
    /**
     * Test: Get all sheets without filter
     * Expected: returns all sheets with relations
     */
    it('should return all sheets when no courseId provided', async () => {
      // Arrange
      const sheets = [
        createMockSheet({ id: 'sheet-1' }),
        createMockSheet({ id: 'sheet-2' }),
      ];
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(sheets),
      };
      sheetRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toHaveLength(2);
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('sheet.questions', 'question');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('sheet.course', 'course');
    });

    /**
     * Test: Filter sheets by course
     * Expected: returns only course sheets
     */
    it('should filter sheets by courseId', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockSheet]),
      };
      sheetRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.findAll('course-123');

      // Assert
      expect(queryBuilder.where).toHaveBeenCalledWith(
        'sheet.courseId = :courseId',
        { courseId: 'course-123' },
      );
    });

    /**
     * Test: Empty sheets list
     * Expected: returns empty array
     */
    it('should return empty array when no sheets exist', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      sheetRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual([]);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find One Sheet
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findOne', () => {
    /**
     * Test: Get sheet by ID
     * Expected: returns sheet with all relations
     */
    it('should return sheet with all relations', async () => {
      // Arrange
      const sheetWithRelations = {
        ...mockSheet,
        course: { id: 'course-123', name: 'Test Course' },
        questions: mockQuestions.map((q) => ({
          ...q,
          testCases: q.id === 'q-1' ? mockTestCases : [],
          mcqOptions: q.id === 'q-2' ? mockMCQOptions : [],
        })),
      };
      sheetRepository.findOne!.mockResolvedValue(sheetWithRelations);

      // Act
      const result = await service.findOne('sheet-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('sheet-123');
      expect(result.questions).toHaveLength(2);
      expect(sheetRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'sheet-123' },
        relations: ['course', 'questions', 'questions.testCases', 'questions.mcqOptions'],
      });
    });

    /**
     * Test: Get non-existent sheet
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when sheet not found', async () => {
      // Arrange
      sheetRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('nonexistent')).rejects.toThrow(
        'Sheet with ID nonexistent not found',
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Clone Sheet
  // ═══════════════════════════════════════════════════════════════════════════
  describe('clone', () => {
    /**
     * Test: Clone sheet with default title
     * Expected: new sheet with "(Copy)" suffix
     */
    it('should clone sheet with default title', async () => {
      // Arrange
      const originalSheet = {
        ...mockSheet,
        questions: [],
      };
      const clonedSheet = {
        id: 'cloned-sheet-id',
        title: 'Practice Problems (Copy)',
        description: mockSheet.description,
        courseId: mockSheet.courseId,
        isPublic: mockSheet.isPublic,
        questions: [],
      };

      sheetRepository.findOne!.mockResolvedValueOnce(originalSheet);
      sheetRepository.create!.mockReturnValue(clonedSheet);
      sheetRepository.save!.mockResolvedValue(clonedSheet);
      sheetRepository.findOne!.mockResolvedValueOnce(clonedSheet);

      // Act
      const result = await service.clone('sheet-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.title).toBe('Practice Problems (Copy)');
      expect(result.id).not.toBe('sheet-123');
    });

    /**
     * Test: Clone sheet with custom title
     * Expected: new sheet with custom title
     */
    it('should clone sheet with custom title', async () => {
      // Arrange
      const originalSheet = {
        ...mockSheet,
        questions: [],
      };
      const clonedSheet = {
        id: 'cloned-sheet-id',
        title: 'Custom Clone Title',
        description: mockSheet.description,
        courseId: mockSheet.courseId,
        isPublic: mockSheet.isPublic,
        questions: [],
      };

      sheetRepository.findOne!.mockResolvedValueOnce(originalSheet);
      sheetRepository.create!.mockReturnValue(clonedSheet);
      sheetRepository.save!.mockResolvedValue(clonedSheet);
      sheetRepository.findOne!.mockResolvedValueOnce(clonedSheet);

      // Act
      const result = await service.clone('sheet-123', 'Custom Clone Title');

      // Assert
      expect(result.title).toBe('Custom Clone Title');
    });

    /**
     * Test: Clone sheet includes all questions
     * Expected: all questions duplicated
     */
    it('should clone sheet with all questions', async () => {
      // Arrange
      const originalSheet = {
        ...mockSheet,
        questions: mockQuestions.map((q) => ({
          ...q,
          testCases: [],
          mcqOptions: [],
        })),
      };

      const clonedSheet = {
        id: 'cloned-sheet-id',
        title: 'Practice Problems (Copy)',
        description: mockSheet.description,
        courseId: mockSheet.courseId,
        isPublic: mockSheet.isPublic,
      };

      sheetRepository.findOne!.mockResolvedValueOnce(originalSheet);
      sheetRepository.create!.mockReturnValue(clonedSheet);
      sheetRepository.save!.mockResolvedValue(clonedSheet);
      
      // Mock question creation
      questionRepository.create!.mockImplementation((q) => ({ id: `cloned-${q.title}`, ...q }));
      questionRepository.save!.mockImplementation((q) => Promise.resolve(q));

      // Mock final findOne to return cloned sheet with questions
      sheetRepository.findOne!.mockResolvedValueOnce({
        ...clonedSheet,
        questions: [
          { id: 'cloned-q-1', title: 'Question 1' },
          { id: 'cloned-q-2', title: 'Question 2' },
        ],
      });

      // Act
      const result = await service.clone('sheet-123');

      // Assert
      expect(questionRepository.create).toHaveBeenCalledTimes(2);
      expect(questionRepository.save).toHaveBeenCalledTimes(2);
    });

    /**
     * Test: Clone copies test cases for coding questions
     * Expected: test cases duplicated with new question ID
     */
    it('should clone test cases for coding questions', async () => {
      // Arrange
      const originalSheet = {
        ...mockSheet,
        questions: [
          {
            ...mockQuestions[0],
            testCases: mockTestCases,
            mcqOptions: [],
          },
        ],
      };

      const clonedSheet = {
        id: 'cloned-sheet-id',
        title: 'Practice Problems (Copy)',
        description: mockSheet.description,
        courseId: mockSheet.courseId,
        isPublic: mockSheet.isPublic,
      };

      sheetRepository.findOne!.mockResolvedValueOnce(originalSheet);
      sheetRepository.create!.mockReturnValue(clonedSheet);
      sheetRepository.save!.mockResolvedValue(clonedSheet);
      
      questionRepository.create!.mockImplementation((q) => ({ id: 'cloned-q-id', ...q }));
      questionRepository.save!.mockImplementation((q) => Promise.resolve(q));
      
      testCaseRepository.create!.mockImplementation((tc) => tc);
      testCaseRepository.save!.mockResolvedValue([]);

      sheetRepository.findOne!.mockResolvedValueOnce({
        ...clonedSheet,
        questions: [],
      });

      // Act
      await service.clone('sheet-123');

      // Assert
      expect(testCaseRepository.create).toHaveBeenCalledTimes(2);
      expect(testCaseRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Clone copies MCQ options for MCQ questions
     * Expected: options duplicated with new question ID
     */
    it('should clone MCQ options for MCQ questions', async () => {
      // Arrange
      const originalSheet = {
        ...mockSheet,
        questions: [
          {
            ...mockQuestions[1],
            testCases: [],
            mcqOptions: mockMCQOptions,
          },
        ],
      };

      const clonedSheet = {
        id: 'cloned-sheet-id',
        title: 'Practice Problems (Copy)',
        description: mockSheet.description,
        courseId: mockSheet.courseId,
        isPublic: mockSheet.isPublic,
      };

      sheetRepository.findOne!.mockResolvedValueOnce(originalSheet);
      sheetRepository.create!.mockReturnValue(clonedSheet);
      sheetRepository.save!.mockResolvedValue(clonedSheet);
      
      questionRepository.create!.mockImplementation((q) => ({ id: 'cloned-q-id', ...q }));
      questionRepository.save!.mockImplementation((q) => Promise.resolve(q));
      
      mcqOptionRepository.create!.mockImplementation((opt) => opt);
      mcqOptionRepository.save!.mockResolvedValue([]);

      sheetRepository.findOne!.mockResolvedValueOnce({
        ...clonedSheet,
        questions: [],
      });

      // Act
      await service.clone('sheet-123');

      // Assert
      expect(mcqOptionRepository.create).toHaveBeenCalledTimes(2);
      expect(mcqOptionRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Clone non-existent sheet
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when sheet to clone not found', async () => {
      // Arrange
      sheetRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.clone('nonexistent')).rejects.toThrow(NotFoundException);
    });

    /**
     * Test: Clone preserves all question properties
     * Expected: all fields copied to new question
     */
    it('should preserve question properties during clone', async () => {
      // Arrange
      const questionWithAllProps = {
        id: 'q-full',
        sheetId: 'sheet-123',
        type: MockQuestionType.CODING,
        title: 'Full Question',
        description: 'Complete description',
        difficulty: MockDifficulty.HARD,
        points: 25,
        tags: ['algorithm', 'dp'],
        language: 'python',
        starterCode: 'def solve():\n    pass',
        constraints: '1 <= n <= 10000',
        examples: [{ input: '1', output: '2', explanation: 'test' }],
        testCases: [],
        mcqOptions: [],
      };

      const originalSheet = {
        ...mockSheet,
        questions: [questionWithAllProps],
      };

      const clonedSheet = {
        id: 'cloned-sheet-id',
        title: 'Practice Problems (Copy)',
        description: mockSheet.description,
        courseId: mockSheet.courseId,
        isPublic: mockSheet.isPublic,
      };

      sheetRepository.findOne!.mockResolvedValueOnce(originalSheet);
      sheetRepository.create!.mockReturnValue(clonedSheet);
      sheetRepository.save!.mockResolvedValue(clonedSheet);
      
      let createdQuestion: any;
      questionRepository.create!.mockImplementation((q) => {
        createdQuestion = { id: 'new-q-id', ...q };
        return createdQuestion;
      });
      questionRepository.save!.mockImplementation((q) => Promise.resolve(q));

      sheetRepository.findOne!.mockResolvedValueOnce({
        ...clonedSheet,
        questions: [],
      });

      // Act
      await service.clone('sheet-123');

      // Assert
      expect(questionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          sheetId: 'cloned-sheet-id',
          type: questionWithAllProps.type,
          title: questionWithAllProps.title,
          description: questionWithAllProps.description,
          difficulty: questionWithAllProps.difficulty,
          points: questionWithAllProps.points,
          tags: questionWithAllProps.tags,
          language: questionWithAllProps.language,
          starterCode: questionWithAllProps.starterCode,
          constraints: questionWithAllProps.constraints,
          examples: questionWithAllProps.examples,
        }),
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Update Sheet
  // ═══════════════════════════════════════════════════════════════════════════
  describe('update', () => {
    /**
     * Test: Update sheet title and description
     * Expected: sheet updated and saved
     */
    it('should update sheet fields', async () => {
      // Arrange
      sheetRepository.findOne!.mockResolvedValueOnce({ ...mockSheet });
      sheetRepository.save!.mockResolvedValue({
        ...mockSheet,
        title: 'Updated Title',
        description: 'Updated Description',
      });
      sheetRepository.findOne!.mockResolvedValueOnce({
        ...mockSheet,
        title: 'Updated Title',
        description: 'Updated Description',
        questions: [],
      });

      // Act
      const result = await service.update('sheet-123', {
        title: 'Updated Title',
        description: 'Updated Description',
      });

      // Assert
      expect(result.title).toBe('Updated Title');
      expect(result.description).toBe('Updated Description');
      expect(sheetRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Update non-existent sheet
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when updating non-existent sheet', async () => {
      // Arrange
      sheetRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.update('nonexistent', { title: 'New' })).rejects.toThrow(
        NotFoundException,
      );
    });

    /**
     * Test: Update isPublic flag
     * Expected: isPublic updated correctly
     */
    it('should update isPublic flag', async () => {
      // Arrange
      sheetRepository.findOne!.mockResolvedValueOnce({ ...mockSheet, isPublic: false });
      sheetRepository.save!.mockResolvedValue({
        ...mockSheet,
        isPublic: true,
      });
      sheetRepository.findOne!.mockResolvedValueOnce({
        ...mockSheet,
        isPublic: true,
        questions: [],
      });

      // Act
      const result = await service.update('sheet-123', { isPublic: true });

      // Assert
      expect(result.isPublic).toBe(true);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Delete Sheet
  // ═══════════════════════════════════════════════════════════════════════════
  describe('delete', () => {
    /**
     * Test: Delete sheet successfully
     * Expected: sheet removed from database
     */
    it('should delete sheet successfully', async () => {
      // Arrange
      sheetRepository.delete!.mockResolvedValue({ affected: 1 });

      // Act
      await service.delete('sheet-123');

      // Assert
      expect(sheetRepository.delete).toHaveBeenCalledWith('sheet-123');
    });

    /**
     * Test: Delete non-existent sheet
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when sheet not found', async () => {
      // Arrange
      sheetRepository.delete!.mockResolvedValue({ affected: 0 });

      // Act & Assert
      await expect(service.delete('nonexistent')).rejects.toThrow(NotFoundException);
      await expect(service.delete('nonexistent')).rejects.toThrow(
        'Sheet with ID nonexistent not found',
      );
    });
  });
});
