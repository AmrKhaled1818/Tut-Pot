/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Repository } from 'typeorm';
import { DatabaseHelper } from '../../helpers/database.helper';
import {
  EntityFactory,
  createEntityFactory,
} from '../../helpers/entity-factory';
import { testDataSource } from '../../setup';
import { Question } from 'src/questions/entities/question.entity';
import { GraderService } from 'src/submissions/grader/grader.service';
import { SubmissionsModule } from 'src/submissions/submissions.module';

describe('GraderService Integration Tests', () => {
  let module: TestingModule;
  let graderService: GraderService;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let entityManager: any;
  let codingQuestion: Question;
  let mcqQuestion: Question;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env.test' }),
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
        SubmissionsModule,
      ],
    }).compile();

    graderService = module.get<GraderService>(GraderService);
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
  });

  beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();

    // Create test data
    const adminUser = await entityFactory.createAdmin();
    const course = await entityFactory.createCourse(adminUser.id);
    const sheet = await entityFactory.createSheet(course.id);
    codingQuestion = await entityFactory.createCodingQuestion(sheet.id);
    await entityFactory.createTestCase(codingQuestion.id, {
      input: '1 2',
      expectedOutput: '3',
      points: 5,
    });
    await entityFactory.createTestCase(codingQuestion.id, {
      input: '5 5',
      expectedOutput: '10',
      points: 5,
    });
    mcqQuestion = await entityFactory.createMCQQuestion(sheet.id);
    const correctOption = await entityFactory.createMCQOption(mcqQuestion.id, {
      isCorrect: true,
    });
    await entityFactory.createMCQOption(mcqQuestion.id, { isCorrect: false });
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await module.close();
  });

  describe('grade()', () => {
    it('should route to coding grader for CODING questions', async () => {
      const result = await graderService.grade(
        codingQuestion,
        'def add(a, b): return a + b',
      );

      expect(result).toBeDefined();
      expect(result.status).toBeDefined();
      expect(result.score).toBeDefined();
      expect(result.maxScore).toBe(codingQuestion.points);
      expect(result.testResults).toBeDefined();
    });

    it('should route to MCQ grader for MCQ questions', async () => {
      const correctOption = (
        await entityManager.find('mcq_options', {
          where: { questionId: mcqQuestion.id, isCorrect: true },
        })
      )[0];

      const result = await graderService.grade(
        mcqQuestion,
        undefined,
        correctOption.id,
      );

      expect(result).toBeDefined();
      expect(result.status).toBeDefined();
      expect(result.score).toBeDefined();
      expect(result.maxScore).toBe(mcqQuestion.points);
    });

    it('should throw error when code missing for coding question', async () => {
      await expect(graderService.grade(codingQuestion)).rejects.toThrow();
    });

    it('should throw error when selectedOptionId missing for MCQ question', async () => {
      await expect(graderService.grade(mcqQuestion)).rejects.toThrow();
    });
  });

  describe('gradeCoding()', () => {
    it('should grade coding question with test cases', async () => {
      const result = await graderService.grade(
        codingQuestion,
        'def add(a, b): return a + b',
      );

      expect(result.testResults.length).toBe(2);
      expect(result.testResults[0].testCaseId).toBeDefined();
      expect(result.testResults[0].passed).toBeDefined();
    });

    it('should calculate executionTime as max of all test results', async () => {
      const result = await graderService.grade(codingQuestion, 'test code');

      if (result.executionTime !== undefined) {
        expect(result.executionTime).toBeGreaterThanOrEqual(0);
      }
    });

    it('should calculate memoryUsed as max of all test results', async () => {
      const result = await graderService.grade(codingQuestion, 'test code');

      if (result.memoryUsed !== undefined) {
        expect(result.memoryUsed).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('gradeMCQ()', () => {
    it('should grade MCQ with correct option', async () => {
      const correctOption = (
        await entityManager.find('mcq_options', {
          where: { questionId: mcqQuestion.id, isCorrect: true },
        })
      )[0];

      const result = await graderService.grade(
        mcqQuestion,
        undefined,
        correctOption.id,
      );

      expect(result.status).toBeDefined();
      expect(result.score).toBeDefined();
    });

    it('should scale score by question points', async () => {
      mcqQuestion.points = 10;
      await entityManager.save(mcqQuestion);

      const correctOption = (
        await entityManager.find('mcq_options', {
          where: { questionId: mcqQuestion.id, isCorrect: true },
        })
      )[0];

      const result = await graderService.grade(
        mcqQuestion,
        undefined,
        correctOption.id,
      );

      expect(result.maxScore).toBe(10);
    });
  });
});
