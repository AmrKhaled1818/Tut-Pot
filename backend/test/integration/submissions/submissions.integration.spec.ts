/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Repository } from 'typeorm';
import { SubmissionsService } from '../../../src/submissions/submissions.service';
import { SubmissionsModule } from '../../../src/submissions/submissions.module';
import {
  Submission,
  SubmissionStatus,
} from '../../../src/submissions/entities/submission.entity';
import {
  Session,
  SessionStatus,
} from '../../../src/sessions/entities/session.entity';
import { DatabaseHelper } from '../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../helpers/entity-factory';
import {
  SessionStatusHelper,
  createSessionStatusHelper,
} from '../helpers/session-status.helper';
import { TimeManipulationHelper } from '../helpers/time-manipulation.helper';
import { testDataSource } from '../setup';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { SupportedLanguage } from '../../../src/questions/entities/question.entity';
import { MCQOption } from '../../../src/questions/entities/mcq-option.entity';

describe('SubmissionsService Integration Tests', () => {
  let module: TestingModule;
  let submissionsService: SubmissionsService;
  let submissionRepository: Repository<Submission>;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let sessionStatusHelper: SessionStatusHelper;
  let entityManager: any;
  let studentUser: any;
  let course: any;
  let sheet: any;
  let activeSession: Session;
  let codingQuestion: any;
  let mcqQuestion: any;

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
            password:
              !process.env.DB_PASSWORD || process.env.DB_PASSWORD === ''
                ? undefined
                : process.env.DB_PASSWORD,
            database: process.env.DB_DATABASE || 'bytebattle_test',
            entities: ['src/**/*.entity.ts'],
            synchronize: true,
            logging: false,
          }),
        }),
        SubmissionsModule,
      ],
    }).compile();

    submissionsService = module.get<SubmissionsService>(SubmissionsService);
    submissionRepository = module.get<Repository<Submission>>(
      getRepositoryToken(Submission),
    );
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
    sessionStatusHelper = createSessionStatusHelper(entityManager);
  });

  beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();

    // Create test data
    const adminUser = await entityFactory.createAdmin();
    studentUser = await entityFactory.createStudent();
    course = await entityFactory.createCourse(adminUser.id);
    sheet = await entityFactory.createSheet(course.id);
    activeSession = await sessionStatusHelper.createActiveSession(course.id);
    codingQuestion = await entityFactory.createCodingQuestion(sheet.id);
    await entityFactory.createTestCase(codingQuestion.id);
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
    await databaseHelper.cleanDatabase();
    await module.close();
  });

  describe('submit()', () => {
    it('should submit coding answer and store test results', async () => {
      const submitDto = {
        questionId: codingQuestion.id,
        sessionId: activeSession.id,
        code: 'def add(a, b): return a + b',
        language: SupportedLanguage.PYTHON,
      };

      const submission = await submissionsService.submit(
        submitDto,
        studentUser.id,
      );

      expect(submission).toBeDefined();
      expect(submission.questionId).toBe(codingQuestion.id);
      expect(submission.sessionId).toBe(activeSession.id);
      expect(submission.userId).toBe(studentUser.id);
      expect(submission.code).toBe(submitDto.code);
    });

    it('should submit MCQ answer and grade correctly', async () => {
      const correctOption = (
        await entityManager.find(MCQOption, {
          where: { questionId: mcqQuestion.id, isCorrect: true },
        })
      )[0];

      const submitDto = {
        questionId: mcqQuestion.id,
        sessionId: activeSession.id,
        selectedOptionId: correctOption.id,
      };

      const submission = await submissionsService.submit(
        submitDto,
        studentUser.id,
      );

      expect(submission).toBeDefined();
      expect(submission.selectedOptionId).toBe(correctOption.id);
    });

    it('should throw NotFoundException when question does not exist', async () => {
      const submitDto = {
        questionId: '00000000-0000-0000-0000-000000000000',
        sessionId: activeSession.id,
        code: 'test code',
      };

      await expect(
        submissionsService.submit(submitDto, studentUser.id),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when session is not active', async () => {
      const closedSession = await sessionStatusHelper.createClosedSession(
        course.id,
      );
      const submitDto = {
        questionId: codingQuestion.id,
        sessionId: closedSession.id,
        code: 'test code',
      };

      await expect(
        submissionsService.submit(submitDto, studentUser.id),
      ).rejects.toThrow(BadRequestException);
    });

    it('should enforce maxAttempts limit', async () => {
      const session = await sessionStatusHelper.createActiveSession(course.id, {
        maxAttempts: 2,
      });

      const submitDto = {
        questionId: codingQuestion.id,
        sessionId: session.id,
        code: 'test code',
      };

      await submissionsService.submit(submitDto, studentUser.id);
      await submissionsService.submit(submitDto, studentUser.id);

      await expect(
        submissionsService.submit(submitDto, studentUser.id),
      ).rejects.toThrow(BadRequestException);
    });

    it('should increment attemptNumber correctly', async () => {
      const submitDto = {
        questionId: codingQuestion.id,
        sessionId: activeSession.id,
        code: 'test code',
      };

      const submission1 = await submissionsService.submit(
        submitDto,
        studentUser.id,
      );
      expect(submission1.attemptNumber).toBe(1);

      const submission2 = await submissionsService.submit(
        submitDto,
        studentUser.id,
      );
      expect(submission2.attemptNumber).toBe(2);
    });
  });

  describe('findAll()', () => {
    beforeEach(async () => {
      await submissionsService.submit(
        {
          questionId: codingQuestion.id,
          sessionId: activeSession.id,
          code: 'test',
        },
        studentUser.id,
      );
    });

    it('should return submissions filtered by sessionId', async () => {
      const submissions = await submissionsService.findAll(activeSession.id);
      expect(submissions.length).toBeGreaterThan(0);
      submissions.forEach((s) => expect(s.sessionId).toBe(activeSession.id));
    });

    it('should return submissions filtered by questionId', async () => {
      const submissions = await submissionsService.findAll(
        undefined,
        codingQuestion.id,
      );
      expect(submissions.length).toBeGreaterThan(0);
      submissions.forEach((s) => expect(s.questionId).toBe(codingQuestion.id));
    });

    it('should return submissions filtered by userId', async () => {
      const submissions = await submissionsService.findAll(
        undefined,
        undefined,
        studentUser.id,
      );
      expect(submissions.length).toBeGreaterThan(0);
      submissions.forEach((s) => expect(s.userId).toBe(studentUser.id));
    });
  });

  describe('findOne()', () => {
    it('should return submission with all relations', async () => {
      const submission = await submissionsService.submit(
        {
          questionId: codingQuestion.id,
          sessionId: activeSession.id,
          code: 'test',
        },
        studentUser.id,
      );

      const result = await submissionsService.findOne(submission.id);

      expect(result).toBeDefined();
      expect(result.question).toBeDefined();
      expect(result.session).toBeDefined();
      expect(result.user).toBeDefined();
    });

    it('should throw NotFoundException when submission does not exist', async () => {
      await expect(
        submissionsService.findOne('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
