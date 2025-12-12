/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { MCQGraderService } from 'src/submissions/grader/mcq-grader.service';
import { SubmissionsModule } from 'src/submissions/submissions.module';
import { MCQOption } from 'src/questions/entities/mcq-option.entity';
import { DatabaseHelper } from '../../helpers/database.helper';
import {
  EntityFactory,
  createEntityFactory,
} from '../../helpers/entity-factory';
import { testDataSource } from '../../setup';

describe('MCQGraderService Integration Tests', () => {
  let module: TestingModule;
  let mcqGraderService: MCQGraderService;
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

    mcqGraderService = module.get<MCQGraderService>(MCQGraderService);
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await databaseHelper.cleanDatabase();
    await module.close();
  });

  describe('grade()', () => {
    it('should return passed=true when correct option selected', async () => {
      const question = await entityFactory.createMCQQuestion('sheet-id');
      const correctOption = await entityFactory.createMCQOption(question.id, {
        isCorrect: true,
      });
      await entityFactory.createMCQOption(question.id, { isCorrect: false });

      const options = await entityManager.find(MCQOption, {
        where: { questionId: question.id },
      });

      const result = mcqGraderService.grade(correctOption.id, options);

      expect(result.passed).toBe(true);
      expect(result.score).toBe(1);
      expect(result.maxScore).toBe(1);
    });

    it('should return passed=false when incorrect option selected', async () => {
      const question = await entityFactory.createMCQQuestion('sheet-id');
      const correctOption = await entityFactory.createMCQOption(question.id, {
        isCorrect: true,
      });
      const incorrectOption = await entityFactory.createMCQOption(question.id, {
        isCorrect: false,
      });

      const options = await entityManager.find(MCQOption, {
        where: { questionId: question.id },
      });

      const result = mcqGraderService.grade(incorrectOption.id, options);

      expect(result.passed).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should return passed=false when option ID not found', async () => {
      const question = await entityFactory.createMCQQuestion('sheet-id');
      await entityFactory.createMCQOption(question.id, { isCorrect: true });

      const options = await entityManager.find(MCQOption, {
        where: { questionId: question.id },
      });

      const result = mcqGraderService.grade('00000000-0000-0000-0000-000000000000', options);

      expect(result.passed).toBe(false);
      expect(result.score).toBe(0);
    });

    it('should handle empty options array', async () => {
      const result = mcqGraderService.grade('any-id', []);

      expect(result.passed).toBe(false);
      expect(result.score).toBe(0);
    });
  });
});
