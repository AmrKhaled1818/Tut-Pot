/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import { DataSource } from 'typeorm';
import { User } from '../../src/auth/entities/user.entity';
import { Course } from '../../src/courses/entities/course.entity';
import { Sheet } from '../../src/sheets/entities/sheet.entity';
import { Session } from '../../src/sessions/entities/session.entity';
import { Question } from '../../src/questions/entities/question.entity';
import { TestCase } from '../../src/questions/entities/test-case.entity';
import { MCQOption } from '../../src/questions/entities/mcq-option.entity';
import { Submission } from '../../src/submissions/entities/submission.entity';
import { TestResult } from '../../src/submissions/entities/test-result.entity';

// Global app instance for E2E tests
let app: INestApplication;
let testDataSource: DataSource;

/**
 * Bootstrap the NestJS application for E2E testing
 * Configures validation pipes and initializes the app
 */
export async function bootstrapE2EApp(): Promise<INestApplication> {
  // Load test environment variables
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const dotenv = require('dotenv');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require('path');
    dotenv.config({ path: path.join(__dirname, '../../.env.test') });
  } catch {
    // Environment variables can be set directly
  }

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication();

  // Configure validation pipe exactly like production
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Enable CORS for testing
  app.enableCors({
    origin: '*',
    credentials: true,
  });

  await app.init();

  // Get the DataSource for database operations
  testDataSource = moduleFixture.get<DataSource>(DataSource);

  return app;
}

/**
 * Get the current app instance
 */
export function getApp(): INestApplication {
  if (!app) {
    throw new Error('App not initialized. Call bootstrapE2EApp() first.');
  }
  return app;
}

/**
 * Get the test DataSource
 */
export function getTestDataSource(): DataSource {
  if (!testDataSource) {
    throw new Error('DataSource not initialized. Call bootstrapE2EApp() first.');
  }
  return testDataSource;
}

/**
 * Clean all tables in the test database
 */
export async function cleanDatabase(): Promise<void> {
  if (!testDataSource || !testDataSource.isInitialized) {
    return;
  }

  const entities = testDataSource.entityMetadatas;
  const tableNames = entities
    .map((entity) => `"${entity.tableName}"`)
    .join(', ');

  if (tableNames) {
    await testDataSource.query(
      `TRUNCATE ${tableNames} RESTART IDENTITY CASCADE;`,
    );
  }
}

/**
 * Close the application and database connections
 */
export async function closeE2EApp(): Promise<void> {
  if (app) {
    await app.close();
  }
}

/**
 * Get HTTP server for supertest
 */
export function getHttpServer() {
  return getApp().getHttpServer();
}

// Global setup and teardown
beforeAll(async () => {
  await bootstrapE2EApp();
  console.log('E2E App bootstrapped successfully');
});

afterAll(async () => {
  await cleanDatabase();
  await closeE2EApp();
  console.log('E2E App closed successfully');
});

// Export entities for test factories
export {
  User,
  Course,
  Sheet,
  Session,
  Question,
  TestCase,
  MCQOption,
  Submission,
  TestResult,
};

