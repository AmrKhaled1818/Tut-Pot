/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Repository } from 'typeorm';
import { QuestionsService } from '../../../src/questions/questions.service';
import { QuestionsModule } from '../../../src/questions/questions.module';
import {
  Question,
  QuestionType,
  Difficulty,
  SupportedLanguage,
} from '../../../src/questions/entities/question.entity';
import { TestCase } from '../../../src/questions/entities/test-case.entity';
import { MCQOption } from '../../../src/questions/entities/mcq-option.entity';
import { User, UserRole } from '../../../src/auth/entities/user.entity';
import { DatabaseHelper } from '../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../helpers/entity-factory';
import { testDataSource } from '../setup';
import { NotFoundException } from '@nestjs/common';

describe('QuestionsService Integration Tests', () => {
  let module: TestingModule;
  let questionsService: QuestionsService;
  let questionRepository: Repository<Question>;
  let testCaseRepository: Repository<TestCase>;
  let mcqOptionRepository: Repository<MCQOption>;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let entityManager: any;
  let adminUser: User;
  let course: any;
  let sheet: any;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        TypeOrmModule.forRootAsync({
          useFactory: () => ({
            type: 'postgres',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432', 10),
            username: process.env.DB_USERNAME || 'postgres',
            password: !process.env.DB_PASSWORD || process.env.DB_PASSWORD === '' ? undefined : process.env.DB_PASSWORD,
            database: process.env.DB_DATABASE || 'bytebattle_test',
            entities: ['src/**/*.entity.ts'],
            synchronize: true,
            logging: false,
          }),
        }),
        QuestionsModule,
      ],
    }).compile();

    questionsService = module.get<QuestionsService>(QuestionsService);
    questionRepository = module.get<Repository<Question>>(
      getRepositoryToken(Question),
    );
    testCaseRepository = module.get<Repository<TestCase>>(
      getRepositoryToken(TestCase),
    );
    mcqOptionRepository = module.get<Repository<MCQOption>>(
      getRepositoryToken(MCQOption),
    );
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
  });

  beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();

    // Create test data
    adminUser = await entityFactory.createAdmin();
    course = await entityFactory.createCourse(adminUser.id);
    sheet = await entityFactory.createSheet(course.id);
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await databaseHelper.cleanDatabase();
    await module.close();
  });

  describe('create()', () => {
    it('should create coding question with test cases', async () => {
      const createDto = {
        sheetId: sheet.id,
        type: QuestionType.CODING,
        title: 'Test Coding Question',
        description: 'Solve this problem',
        difficulty: Difficulty.MEDIUM,
        points: 10,
        language: SupportedLanguage.PYTHON,
        testCases: [
          { input: '1 2', expectedOutput: '3', isHidden: false, points: 5 },
          { input: '5 5', expectedOutput: '10', isHidden: true, points: 5 },
        ],
      };

      const question = await questionsService.create(createDto);

      expect(question).toBeDefined();
      expect(question.type).toBe(QuestionType.CODING);
      expect(question.testCases).toHaveLength(2);

      // Verify test cases persisted
      const testCases = await entityManager.find(TestCase, {
        where: { questionId: question.id },
      });
      expect(testCases).toHaveLength(2);
    });

    it('should create MCQ question with options', async () => {
      const createDto = {
        sheetId: sheet.id,
        type: QuestionType.MCQ,
        title: 'Test MCQ Question',
        description: 'Choose the correct answer',
        difficulty: Difficulty.EASY,
        points: 5,
        mcqOptions: [
          { text: 'Option 1', isCorrect: true },
          { text: 'Option 2', isCorrect: false },
          { text: 'Option 3', isCorrect: false },
        ],
      };

      const question = await questionsService.create(createDto);

      expect(question).toBeDefined();
      expect(question.type).toBe(QuestionType.MCQ);
      expect(question.mcqOptions).toHaveLength(3);

      // Verify MCQ options persisted
      const options = await entityManager.find(MCQOption, {
        where: { questionId: question.id },
      });
      expect(options).toHaveLength(3);
    });

    it('should sanitize tags (remove duplicates, empty strings)', async () => {
      const createDto = {
        sheetId: sheet.id,
        type: QuestionType.CODING,
        title: 'Test Question',
        description: 'Test',
        difficulty: Difficulty.MEDIUM,
        points: 10,
        tags: ['tag1', 'tag2', 'tag1', '', '  tag3  ', 'tag2'],
      };

      const question = await questionsService.create(createDto);

      expect(question.tags).toEqual(['tag1', 'tag2', 'tag3']);
    });
  });

  describe('findAll()', () => {
    beforeEach(async () => {
      await entityFactory.createCodingQuestion(sheet.id);
      await entityFactory.createMCQQuestion(sheet.id);
    });

    it('should return all questions when no sheetId provided', async () => {
      const questions = await questionsService.findAll();

      expect(questions.length).toBeGreaterThanOrEqual(2);
    });

    it('should return questions filtered by sheetId', async () => {
      const questions = await questionsService.findAll(sheet.id);

      expect(questions.length).toBeGreaterThanOrEqual(2);
      questions.forEach((q) => {
        expect(q.sheetId).toBe(sheet.id);
      });
    });
  });

  describe('findOne()', () => {
    let question: Question;
    let hiddenTestCase: TestCase;
    let visibleTestCase: TestCase;

    beforeEach(async () => {
      question = await entityFactory.createCodingQuestion(sheet.id);
      hiddenTestCase = await entityFactory.createTestCase(question.id, {
        isHidden: true,
      });
      visibleTestCase = await entityFactory.createTestCase(question.id, {
        isHidden: false,
      });
    });

    it('should return question with all test cases for ADMIN', async () => {
      const result = await questionsService.findOne(
        question.id,
        UserRole.ADMIN,
      );

      expect(result.testCases).toHaveLength(2);
      expect(result.testCases.some((tc) => tc.id === hiddenTestCase.id)).toBe(
        true,
      );
    });

    it('should hide hidden test cases for STUDENT', async () => {
      const result = await questionsService.findOne(
        question.id,
        UserRole.STUDENT,
      );

      expect(result.testCases).toHaveLength(1);
      expect(result.testCases[0].id).toBe(visibleTestCase.id);
      expect(result.testCases.some((tc) => tc.id === hiddenTestCase.id)).toBe(
        false,
      );
    });

    it('should throw NotFoundException when question does not exist', async () => {
      // Use a valid UUID format that doesn't exist in the database
      await expect(questionsService.findOne('00000000-0000-0000-0000-000000000000')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update()', () => {
    let question: Question;

    beforeEach(async () => {
      question = await entityFactory.createCodingQuestion(sheet.id);
      await entityFactory.createTestCase(question.id);
    });

    it('should update question with partial fields', async () => {
      const updateDto = {
        title: 'Updated Title',
        description: 'Updated Description',
      };

      const updated = await questionsService.update(question.id, updateDto);

      expect(updated.title).toBe('Updated Title');
      expect(updated.description).toBe('Updated Description');
    });

    it('should replace test cases when updating', async () => {
      const updateDto = {
        testCases: [
          {
            input: 'new1',
            expectedOutput: 'new1',
            isHidden: false,
            points: 10,
          },
          {
            input: 'new2',
            expectedOutput: 'new2',
            isHidden: false,
            points: 10,
          },
        ],
      };

      const updated = await questionsService.update(question.id, updateDto);

      const testCases = await entityManager.find(TestCase, {
        where: { questionId: question.id },
      });
      expect(testCases).toHaveLength(2);
    });

    it('should sanitize tags on update', async () => {
      const updateDto = {
        tags: ['tag1', 'tag1', '', '  tag2  '],
      };

      const updated = await questionsService.update(question.id, updateDto);

      expect(updated.tags).toEqual(['tag1', 'tag2']);
    });
  });

  describe('delete()', () => {
    it('should delete question and cascade to test cases and options', async () => {
      const question = await entityFactory.createCodingQuestion(sheet.id);
      const testCase = await entityFactory.createTestCase(question.id);
      const option = await entityFactory.createMCQOption(question.id);

      await questionsService.delete(question.id);

      const deletedQuestion = await entityManager.findOne(Question, {
        where: { id: question.id },
      });
      const deletedTestCase = await entityManager.findOne(TestCase, {
        where: { id: testCase.id },
      });
      const deletedOption = await entityManager.findOne(MCQOption, {
        where: { id: option.id },
      });

      expect(deletedQuestion).toBeNull();
      expect(deletedTestCase).toBeNull();
      expect(deletedOption).toBeNull();
    });
  });
});
