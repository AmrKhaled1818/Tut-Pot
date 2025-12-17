/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { DataSource } from 'typeorm';
import * as os from 'os';
import { User } from '../../src/auth/entities/user.entity';
import { Course } from '../../src/courses/entities/course.entity';
import { Sheet } from '../../src/sheets/entities/sheet.entity';
import { Session } from '../../src/sessions/entities/session.entity';
import { Question } from '../../src/questions/entities/question.entity';
import { TestCase } from '../../src/questions/entities/test-case.entity';
import { MCQOption } from '../../src/questions/entities/mcq-option.entity';
import { Submission } from '../../src/submissions/entities/submission.entity';
import { TestResult } from '../../src/submissions/entities/test-result.entity';

// Global test database connection
let testDataSource: DataSource;

beforeAll(async () => {
  // Load environment variables from .env.test if it exists
  // Note: dotenv is optional - environment variables can also be set directly
  try {
    // Try to load .env.test if dotenv is available
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const dotenv = require('dotenv');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require('path');
    dotenv.config({ path: path.join(__dirname, '../../.env.test') });
  } catch (e) {
    // dotenv might not be installed or .env.test might not exist
    // That's okay - we'll use environment variables or defaults
    // Environment variables can be set directly or via system environment
  }

  // Create test database connection
  // Handle password - if empty string or undefined, use undefined (for trust auth)
  const dbPassword = process.env.DB_PASSWORD;
  const password = !dbPassword || dbPassword === '' ? undefined : dbPassword;
  
  testDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: password,
    database: process.env.DB_DATABASE || 'bytebattle_test',
    synchronize: true,
    logging: process.env.DB_LOGGING === 'true',
    entities: [
      User,
      Course,
      Sheet,
      Session,
      Question,
      TestCase,
      MCQOption,
      Submission,
      TestResult,
    ],
  });

  try {
    await testDataSource.initialize();
    console.log('Test database connected successfully');
  } catch (error) {
    console.error('Failed to connect to test database:', error);
    throw error;
  }
});

afterAll(async () => {
  if (testDataSource && testDataSource.isInitialized) {
    await testDataSource.destroy();
    console.log('Test database connection closed');
  }
});

// Export for use in tests
export { testDataSource };
