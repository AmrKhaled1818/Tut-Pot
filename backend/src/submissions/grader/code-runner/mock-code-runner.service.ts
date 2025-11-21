import { Injectable } from '@nestjs/common';
import { TestCase } from '../../../questions/entities/test-case.entity';

export interface CodeExecutionResult {
  passed: boolean;
  actualOutput: string;
  executionTime: number;
  memoryUsed: number;
  error?: string;
}

@Injectable()
export class MockCodeRunnerService {
  async executeCode(
    code: string,
    testCase: TestCase,
  ): Promise<CodeExecutionResult> {
    // Mock implementation: Simulate code execution
    // For beta, we'll do simple string matching or pattern recognition
    // In production, this would execute code in a sandboxed environment

    await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 200)); // Simulate execution time

    // Simple mock: Check if code contains expected output pattern
    // This is a placeholder - real implementation would execute the code
    const passed = this.mockEvaluate(code, testCase);
    const actualOutput = passed ? testCase.expectedOutput : 'Wrong output';

    return {
      passed,
      actualOutput,
      executionTime: 0.01 + Math.random() * 0.05,
      memoryUsed: 256 + Math.floor(Math.random() * 512),
      error: passed ? undefined : 'Test case failed',
    };
  }

  private mockEvaluate(code: string, testCase: TestCase): boolean {
    // Very basic mock evaluation
    // In production, this would:
    // 1. Parse the code
    // 2. Execute it with the test case input
    // 3. Compare actual vs expected output

    // For now, return random result (70% pass rate for demo)
    // This allows testing both pass and fail scenarios
    return Math.random() > 0.3;
  }
}

