/**
 * TutPot Backend Unit Tests - Global Setup
 * 
 * This file contains global test setup, utilities, and helper functions
 * used across all unit tests.
 */

import { Test, TestingModule } from '@nestjs/testing';

/**
 * Creates a testing module with the provided configuration
 * @param providers - Array of providers to include in the module
 * @returns Compiled TestingModule
 */
export async function createTestingModule(
  providers: any[],
): Promise<TestingModule> {
  const module = await Test.createTestingModule({
    providers,
  }).compile();

  return module;
}

/**
 * Generates a random UUID for testing
 */
export function generateTestUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Creates a mock date for consistent testing
 */
export function createMockDate(daysFromNow: number = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date;
}

/**
 * Waits for a specified duration (useful for async tests)
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Test result documentation helper
 */
export interface TestResult {
  testId: string;
  status: 'PASSED' | 'FAILED' | 'SKIPPED';
  executionTime: number;
  description: string;
  expected: string;
  actual: string;
  notes?: string;
}

/**
 * Formats test result for documentation
 */
export function formatTestResult(result: TestResult): string {
  const statusEmoji = result.status === 'PASSED' ? '✅' : result.status === 'FAILED' ? '❌' : '⏭️';
  return `
═══════════════════════════════════════════════════════════════
Test ID: ${result.testId}
Status: ${result.status} ${statusEmoji}
Execution Time: ${result.executionTime} ms
Description: ${result.description}
Expected: ${result.expected}
Actual: ${result.actual}
${result.notes ? `Notes: ${result.notes}` : ''}
═══════════════════════════════════════════════════════════════
`;
}

// Global test setup
beforeAll(() => {
  // Silence console during tests (optional - comment out for debugging)
  // jest.spyOn(console, 'log').mockImplementation(() => {});
  // jest.spyOn(console, 'error').mockImplementation(() => {});
});

// Global test teardown
afterAll(() => {
  jest.restoreAllMocks();
});
