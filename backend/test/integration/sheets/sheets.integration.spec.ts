/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Repository } from 'typeorm';
import { SheetsService } from '../../../src/sheets/sheets.service';
import { SheetsModule } from '../../../src/sheets/sheets.module';
import { Sheet } from '../../../src/sheets/entities/sheet.entity';
import {
  Question,
  QuestionType,
} from '../../../src/questions/entities/question.entity';
import { DatabaseHelper } from '../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../helpers/entity-factory';
import { testDataSource } from '../setup';
import { NotFoundException } from '@nestjs/common';

describe('SheetsService Integration Tests', () => {
  let module: TestingModule;
  let sheetsService: SheetsService;
  let sheetRepository: Repository<Sheet>;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let entityManager: any;
  let adminUser: any;
  let course: any;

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
        SheetsModule,
      ],
    }).compile();

    sheetsService = module.get<SheetsService>(SheetsService);
    sheetRepository = module.get<Repository<Sheet>>(getRepositoryToken(Sheet));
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
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await module.close();
  });

  describe('create()', () => {
    it('should create sheet with course relationship', async () => {
      const createDto = {
        title: 'Test Sheet',
        description: 'Test Description',
        courseId: course.id,
        isPublic: false,
      };

      const sheet = await sheetsService.create(createDto);

      expect(sheet).toBeDefined();
      expect(sheet.title).toBe(createDto.title);
      expect(sheet.courseId).toBe(course.id);
    });
  });

  describe('findAll()', () => {
    beforeEach(async () => {
      await entityFactory.createSheet(course.id);
      await entityFactory.createSheet(course.id);
    });

    it('should return all sheets when no courseId provided', async () => {
      const sheets = await sheetsService.findAll();
      expect(sheets.length).toBeGreaterThanOrEqual(2);
    });

    it('should return sheets filtered by courseId', async () => {
      const sheets = await sheetsService.findAll(course.id);
      expect(sheets.length).toBeGreaterThanOrEqual(2);
      sheets.forEach((s) => expect(s.courseId).toBe(course.id));
    });
  });

  describe('findOne()', () => {
    it('should return sheet with questions and relations', async () => {
      const sheet = await entityFactory.createSheet(course.id);
      await entityFactory.createCodingQuestion(sheet.id);

      const result = await sheetsService.findOne(sheet.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(sheet.id);
      expect(result.questions).toBeDefined();
    });

    it('should throw NotFoundException when sheet does not exist', async () => {
      await expect(sheetsService.findOne('00000000-0000-0000-0000-000000000000')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update()', () => {
    it('should update sheet properties', async () => {
      const sheet = await entityFactory.createSheet(course.id);
      const updateDto = { title: 'Updated Title', isPublic: true };

      const updated = await sheetsService.update(sheet.id, updateDto);

      expect(updated.title).toBe('Updated Title');
      expect(updated.isPublic).toBe(true);
    });
  });

  describe('clone()', () => {
    it('should clone sheet with all questions and test cases', async () => {
      const sheet = await entityFactory.createSheet(course.id);
      const question = await entityFactory.createCodingQuestion(sheet.id);
      await entityFactory.createTestCase(question.id);
      await entityFactory.createTestCase(question.id);

      const cloned = await sheetsService.clone(sheet.id);

      expect(cloned.id).not.toBe(sheet.id);
      expect(cloned.title).toContain('Copy');
      expect(cloned.questions).toHaveLength(1);
      expect(cloned.questions[0].id).not.toBe(question.id);
      expect(cloned.questions[0].testCases).toHaveLength(2);
    });

    it('should clone sheet with MCQ questions and options', async () => {
      const sheet = await entityFactory.createSheet(course.id);
      const question = await entityFactory.createMCQQuestion(sheet.id);
      await entityFactory.createMCQOption(question.id, { isCorrect: true });
      await entityFactory.createMCQOption(question.id, { isCorrect: false });

      const cloned = await sheetsService.clone(sheet.id);

      expect(cloned.questions).toHaveLength(1);
      expect(cloned.questions[0].mcqOptions).toHaveLength(2);
    });
  });

  describe('delete()', () => {
    it('should delete sheet and cascade to questions', async () => {
      const sheet = await entityFactory.createSheet(course.id);
      const question = await entityFactory.createCodingQuestion(sheet.id);

      await sheetsService.delete(sheet.id);

      const deletedSheet = await entityManager.findOne(Sheet, {
        where: { id: sheet.id },
      });
      const deletedQuestion = await entityManager.findOne(Question, {
        where: { id: question.id },
      });

      expect(deletedSheet).toBeNull();
      expect(deletedQuestion).toBeNull();
    });
  });
});
