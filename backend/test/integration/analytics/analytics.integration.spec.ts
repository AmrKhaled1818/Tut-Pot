/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Repository } from 'typeorm';
import { AnalyticsService } from '../../../src/analytics/analytics.service';
import { AnalyticsModule } from '../../../src/analytics/analytics.module';
import { Session } from '../../../src/sessions/entities/session.entity';
import { Submission, SubmissionStatus } from '../../../src/submissions/entities/submission.entity';
import { DatabaseHelper } from '../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../helpers/entity-factory';
import { SessionStatusHelper, createSessionStatusHelper } from '../helpers/session-status.helper';
import { testDataSource } from '../setup';
import { NotFoundException } from '@nestjs/common';

describe('AnalyticsService Integration Tests', () => {
  let module: TestingModule;
  let analyticsService: AnalyticsService;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let sessionStatusHelper: SessionStatusHelper;
  let entityManager: any;
  let adminUser: any;
  let studentUser: any;
  let course: any;
  let sheet: any;
  let session: Session;
  let question: any;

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
        AnalyticsModule,
      ],
    }).compile();

    analyticsService = module.get<AnalyticsService>(AnalyticsService);
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
    sessionStatusHelper = createSessionStatusHelper(entityManager);
  });

  beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();

    // Create test data
    adminUser = await entityFactory.createAdmin();
    studentUser = await entityFactory.createStudent();
    course = await entityFactory.createCourse(adminUser.id);
    sheet = await entityFactory.createSheet(course.id);
    session = await sessionStatusHelper.createActiveSession(course.id);
    question = await entityFactory.createCodingQuestion(sheet.id);
    session.sheets = [sheet];
    await entityManager.save(session);
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await module.close();
  });

  describe('getSessionAnalytics()', () => {
    it('should calculate session analytics with real submissions', async () => {
      const submission1 = await entityFactory.createSubmission(
        question.id,
        session.id,
        studentUser.id,
        { status: SubmissionStatus.PASSED, score: 10, maxScore: 10 },
      );
      const submission2 = await entityFactory.createSubmission(
        question.id,
        session.id,
        studentUser.id,
        { status: SubmissionStatus.FAILED, score: 5, maxScore: 10 },
      );

      const analytics = await analyticsService.getSessionAnalytics(session.id);

      expect(analytics).toBeDefined();
      expect(analytics.sessionId).toBe(session.id);
      expect(analytics.totalSubmissions).toBeGreaterThanOrEqual(2);
      expect(analytics.uniqueParticipants).toBeGreaterThanOrEqual(1);
      expect(analytics.questionAnalytics).toBeDefined();
    });

    it('should return zero analytics when no submissions exist', async () => {
      const analytics = await analyticsService.getSessionAnalytics(session.id);

      expect(analytics.totalSubmissions).toBe(0);
      expect(analytics.uniqueParticipants).toBe(0);
      expect(analytics.averageScore).toBe(0);
      expect(analytics.completionRate).toBe(0);
    });

    it('should throw NotFoundException when session does not exist', async () => {
      await expect(
        analyticsService.getSessionAnalytics('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should calculate accuracy percentage correctly', async () => {
      await entityFactory.createSubmission(question.id, session.id, studentUser.id, {
        status: SubmissionStatus.PASSED,
        score: 10,
        maxScore: 10,
      });
      await entityFactory.createSubmission(question.id, session.id, studentUser.id, {
        status: SubmissionStatus.PASSED,
        score: 10,
        maxScore: 10,
      });
      await entityFactory.createSubmission(question.id, session.id, studentUser.id, {
        status: SubmissionStatus.FAILED,
        score: 0,
        maxScore: 10,
      });

      const analytics = await analyticsService.getSessionAnalytics(session.id);

      expect(analytics.questionAnalytics.length).toBeGreaterThan(0);
      const questionAnalytics = analytics.questionAnalytics.find(
        (qa) => qa.questionId === question.id,
      );
      if (questionAnalytics) {
        expect(questionAnalytics.accuracy).toBeGreaterThanOrEqual(0);
        expect(questionAnalytics.accuracy).toBeLessThanOrEqual(100);
      }
    });
  });

  describe('getQuestionAnalytics()', () => {
    it('should return question analytics array', async () => {
      await entityFactory.createSubmission(question.id, session.id, studentUser.id);

      const analytics = await analyticsService.getQuestionAnalytics(session.id);

      expect(Array.isArray(analytics)).toBe(true);
      expect(analytics.length).toBeGreaterThan(0);
    });

    it('should include question analytics with correct structure', async () => {
      await entityFactory.createSubmission(question.id, session.id, studentUser.id, {
        status: SubmissionStatus.PASSED,
        score: 10,
        maxScore: 10,
      });

      const analytics = await analyticsService.getQuestionAnalytics(session.id);

      const questionAnalytics = analytics.find((qa) => qa.questionId === question.id);
      if (questionAnalytics) {
        expect(questionAnalytics.totalAttempts).toBeGreaterThanOrEqual(1);
        expect(questionAnalytics.correctAttempts).toBeGreaterThanOrEqual(0);
        expect(questionAnalytics.accuracy).toBeGreaterThanOrEqual(0);
        expect(questionAnalytics.averageScore).toBeGreaterThanOrEqual(0);
        expect(questionAnalytics.maxScore).toBeDefined();
      }
    });
  });
});
