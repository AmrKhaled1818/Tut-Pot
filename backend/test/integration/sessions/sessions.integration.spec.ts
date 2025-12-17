/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Repository } from 'typeorm';
import { SessionsService } from '../../../src/sessions/sessions.service';
import { SessionsModule } from '../../../src/sessions/sessions.module';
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
import { NotFoundException } from '@nestjs/common';

describe('SessionsService Integration Tests', () => {
  let module: TestingModule;
  let sessionsService: SessionsService;
  let sessionRepository: Repository<Session>;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let sessionStatusHelper: SessionStatusHelper;
  let entityManager: any;
  let adminUser: any;
  let course: any;
  let sheet: any;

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
        SessionsModule,
      ],
    }).compile();

    sessionsService = module.get<SessionsService>(SessionsService);
    sessionRepository = module.get<Repository<Session>>(
      getRepositoryToken(Session),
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
    adminUser = await entityFactory.createAdmin();
    course = await entityFactory.createCourse(adminUser.id);
    sheet = await entityFactory.createSheet(course.id);
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await module.close();
  });

  describe('create()', () => {
    it('should create session with ACTIVE status when dates are current', async () => {
      const { opensAt, closesAt } = TimeManipulationHelper.activeSessionRange();
      const createDto = {
        title: 'Active Session',
        courseId: course.id,
        sheetIds: [sheet.id],
        opensAt: opensAt.toISOString(),
        closesAt: closesAt.toISOString(),
      };

      const session = await sessionsService.create(createDto);

      expect(session.status).toBe(SessionStatus.ACTIVE);
    });

    it('should create session with UPCOMING status when dates are future', async () => {
      const { opensAt, closesAt } =
        TimeManipulationHelper.upcomingSessionRange();
      const createDto = {
        title: 'Upcoming Session',
        courseId: course.id,
        sheetIds: [sheet.id],
        opensAt: opensAt.toISOString(),
        closesAt: closesAt.toISOString(),
      };

      const session = await sessionsService.create(createDto);

      expect(session.status).toBe(SessionStatus.UPCOMING);
    });

    it('should throw NotFoundException when sheet does not exist', async () => {
      const createDto = {
        title: 'Test Session',
        courseId: course.id,
        sheetIds: ['00000000-0000-0000-0000-000000000001'],
        opensAt: new Date().toISOString(),
        closesAt: new Date(Date.now() + 3600000).toISOString(),
      };

      await expect(sessionsService.create(createDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findOne()', () => {
    it('should auto-update status from UPCOMING to ACTIVE', async () => {
      const session = await sessionStatusHelper.createUpcomingSession(
        course.id,
      );
      // Manually set opensAt to past to simulate time passing
      session.opensAt = TimeManipulationHelper.past(1);
      await entityManager.save(session);

      const result = await sessionsService.findOne(session.id);

      expect(result.status).toBe(SessionStatus.ACTIVE);
    });
  });

  describe('update()', () => {
    it('should update session and recalculate status', async () => {
      const session = await entityFactory.createSession(course.id);
      const { opensAt, closesAt } = TimeManipulationHelper.activeSessionRange();

      const updated = await sessionsService.update(session.id, {
        opensAt: opensAt.toISOString(),
        closesAt: closesAt.toISOString(),
      });

      expect(updated.status).toBe(SessionStatus.ACTIVE);
    });
  });

  describe('publish()', () => {
    it('should publish draft session and set status based on dates', async () => {
      const session = await sessionStatusHelper.createDraftSession(course.id);
      const { opensAt, closesAt } = TimeManipulationHelper.activeSessionRange();
      session.opensAt = opensAt;
      session.closesAt = closesAt;
      await entityManager.save(session);

      const published = await sessionsService.publish(session.id);

      expect(published.status).toBe(SessionStatus.ACTIVE);
    });
  });
});
