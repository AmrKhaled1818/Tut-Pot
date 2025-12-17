/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { MockCodeRunnerService } from '../../../../../src/submissions/grader/code-runner/mock-code-runner.service';
import { SubmissionsModule } from '../../../../../src/submissions/submissions.module';
import { TestCase } from '../../../../../src/questions/entities/test-case.entity';
import { DatabaseHelper } from '../../../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../../../helpers/entity-factory';
import { testDataSource } from '../../../setup';

describe('MockCodeRunnerService Integration Tests', () => {
  let module: TestingModule;
  let codeRunnerService: MockCodeRunnerService;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let entityManager: any;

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

    codeRunnerService = module.get<MockCodeRunnerService>(MockCodeRunnerService);
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
  });

  beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await databaseHelper.cleanDatabase();
    await module.close();
  });

  describe('executeCode()', () => {
    it('should execute code and return result', async () => {
      // Setup test data
      const adminUser = await entityFactory.createAdmin();
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet = await entityFactory.createSheet(course.id);

      const question = await entityFactory.createCodingQuestion(sheet.id);
      const testCase = await entityFactory.createTestCase(question.id, {
        input: '1 2',
        expectedOutput: '3',
      });

      const result = await codeRunnerService.executeCode('test code', testCase);

      expect(result).toBeDefined();
      expect(result.passed).toBeDefined();
      expect(result.actualOutput).toBeDefined();
      expect(result.executionTime).toBeGreaterThanOrEqual(0);
      expect(result.memoryUsed).toBeGreaterThanOrEqual(0);
    });

    it('should include error when test fails', async () => {
      // Setup test data
      const adminUser = await entityFactory.createAdmin();
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet = await entityFactory.createSheet(course.id);

      const question = await entityFactory.createCodingQuestion(sheet.id);
      const testCase = await entityFactory.createTestCase(question.id);

      const result = await codeRunnerService.executeCode('invalid code', testCase);

      expect(result).toBeDefined();
      if (!result.passed) {
        expect(result.error).toBeDefined();
      }
    });

    it('should simulate execution time', async () => {
      // Setup test data
      const adminUser = await entityFactory.createAdmin();
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet = await entityFactory.createSheet(course.id);

      const question = await entityFactory.createCodingQuestion(sheet.id);
      const testCase = await entityFactory.createTestCase(question.id);

      const result = await codeRunnerService.executeCode('test code', testCase);

      expect(result.executionTime).toBeGreaterThanOrEqual(0);
    });

    it('should simulate memory usage', async () => {
      // Setup test data
      const adminUser = await entityFactory.createAdmin();
      const course = await entityFactory.createCourse(adminUser.id);
      const sheet = await entityFactory.createSheet(course.id);

      const question = await entityFactory.createCodingQuestion(sheet.id);
      const testCase = await entityFactory.createTestCase(question.id);

      const result = await codeRunnerService.executeCode('test code', testCase);

      expect(result.memoryUsed).toBeGreaterThanOrEqual(0);
    });
  });
});
