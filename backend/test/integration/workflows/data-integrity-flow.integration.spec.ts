/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Repository } from 'typeorm';
import { CoursesService } from '../../../src/courses/courses.service';
import { SheetsService } from '../../../src/sheets/sheets.service';
import { QuestionsService } from '../../../src/questions/questions.service';
import { CoursesModule } from '../../../src/courses/courses.module';
import { SheetsModule } from '../../../src/sheets/sheets.module';
import { QuestionsModule } from '../../../src/questions/questions.module';
import { Course } from '../../../src/courses/entities/course.entity';
import { Sheet } from '../../../src/sheets/entities/sheet.entity';
import { Question } from '../../../src/questions/entities/question.entity';
import { TestCase } from '../../../src/questions/entities/test-case.entity';
import { MCQOption } from '../../../src/questions/entities/mcq-option.entity';
import { User, UserRole } from '../../../src/auth/entities/user.entity';
import { DatabaseHelper } from '../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../helpers/entity-factory';
import { testDataSource } from '../setup';

describe('Data Integrity Workflow Integration Tests', () => {
  let module: TestingModule;
  let coursesService: CoursesService;
  let sheetsService: SheetsService;
  let questionsService: QuestionsService;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let entityManager: any;
  let adminUser: User;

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
        CoursesModule,
        SheetsModule,
        QuestionsModule,
      ],
    }).compile();

    coursesService = module.get<CoursesService>(CoursesService);
    sheetsService = module.get<SheetsService>(SheetsService);
    questionsService = module.get<QuestionsService>(QuestionsService);
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
  });

  beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();

    // Create test data
    adminUser = await entityFactory.createAdmin();
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await module.close();
  });

  describe('Cascade Operations', () => {
    it('should cascade delete sheets when course is deleted', async () => {
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet1 = await entityFactory.createSheet(course.id);
      const sheet2 = await entityFactory.createSheet(course.id);

      await coursesService.delete(course.id, adminUser.id);

      const deletedSheet1 = await entityManager.findOne(Sheet, {
        where: { id: sheet1.id },
      });
      const deletedSheet2 = await entityManager.findOne(Sheet, {
        where: { id: sheet2.id },
      });

      expect(deletedSheet1).toBeNull();
      expect(deletedSheet2).toBeNull();
    });

    it('should cascade delete questions when sheet is deleted', async () => {
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet = await entityFactory.createSheet(course.id);
      const question1 = await entityFactory.createCodingQuestion(sheet.id);
      const question2 = await entityFactory.createMCQQuestion(sheet.id);

      await sheetsService.delete(sheet.id);

      const deletedQuestion1 = await entityManager.findOne(Question, {
        where: { id: question1.id },
      });
      const deletedQuestion2 = await entityManager.findOne(Question, {
        where: { id: question2.id },
      });

      expect(deletedQuestion1).toBeNull();
      expect(deletedQuestion2).toBeNull();
    });

    it('should cascade delete test cases and MCQ options when question is deleted', async () => {
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet = await entityFactory.createSheet(course.id);
      const question = await entityFactory.createCodingQuestion(sheet.id);
      const testCase = await entityFactory.createTestCase(question.id);
      const mcqOption = await entityFactory.createMCQOption(question.id);

      await questionsService.delete(question.id);

      const deletedTestCase = await entityManager.findOne(TestCase, {
        where: { id: testCase.id },
      });
      const deletedMcqOption = await entityManager.findOne(MCQOption, {
        where: { id: mcqOption.id },
      });

      expect(deletedTestCase).toBeNull();
      expect(deletedMcqOption).toBeNull();
    });
  });

  describe('Foreign Key Constraints', () => {
    it('should enforce course foreign key in sheets', async () => {
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet = await entityFactory.createSheet(course.id);

      const dbSheet = await entityManager.findOne(Sheet, {
        where: { id: sheet.id },
        relations: ['course'],
      });

      expect(dbSheet.courseId).toBe(course.id);
      expect(dbSheet.course).toBeDefined();
    });

    it('should enforce sheet foreign key in questions', async () => {
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet = await entityFactory.createSheet(course.id);
      const question = await entityFactory.createCodingQuestion(sheet.id);

      const dbQuestion = await entityManager.findOne(Question, {
        where: { id: question.id },
        relations: ['sheet'],
      });

      expect(dbQuestion.sheetId).toBe(sheet.id);
      expect(dbQuestion.sheet).toBeDefined();
    });
  });

  describe('Unique Constraints', () => {
    it('should enforce unique email constraint', async () => {
      await entityFactory.createUser({ email: 'unique@example.com' });

      await expect(
        entityFactory.createUser({ email: 'unique@example.com' }),
      ).rejects.toThrow();
    });

    it('should enforce unique course code constraint', async () => {
      await coursesService.create(
        { name: 'Course 1', code: 'UNIQUE101' },
        adminUser.id,
      );

      await expect(
        coursesService.create(
          { name: 'Course 2', code: 'UNIQUE101' },
          adminUser.id,
        ),
      ).rejects.toThrow();
    });
  });
});
