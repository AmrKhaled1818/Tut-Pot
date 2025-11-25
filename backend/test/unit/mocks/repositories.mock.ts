/**
 * TutPot Backend Unit Tests - Repository Mocks
 * 
 * This file contains mock factories for all TypeORM repositories
 * used in the application.
 */

import { Repository } from 'typeorm';

/**
 * Type for a mocked repository
 */
export type MockRepository<T = any> = Partial<Record<keyof Repository<T>, jest.Mock>>;

/**
 * Creates a mock repository with common TypeORM methods
 */
export function createMockRepository<T = any>(): MockRepository<T> {
  return {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    remove: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      getOne: jest.fn(),
      getManyAndCount: jest.fn(),
      execute: jest.fn(),
    })),
  };
}

/**
 * Mock UserRepository
 */
export function createMockUserRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Mock CourseRepository
 */
export function createMockCourseRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Mock SheetRepository
 */
export function createMockSheetRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Mock SessionRepository
 */
export function createMockSessionRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Mock QuestionRepository
 */
export function createMockQuestionRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Mock TestCaseRepository
 */
export function createMockTestCaseRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Mock MCQOptionRepository
 */
export function createMockMCQOptionRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Mock SubmissionRepository
 */
export function createMockSubmissionRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Mock TestResultRepository
 */
export function createMockTestResultRepository(): MockRepository {
  const mock = createMockRepository();
  return mock;
}

/**
 * Helper to get repository token for NestJS testing
 */
export function getRepositoryToken(entity: any): string {
  return `${entity.name}Repository`;
}
