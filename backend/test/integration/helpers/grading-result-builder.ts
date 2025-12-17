import { GradingResult } from '../../../src/submissions/grader/grader.service';

/**
 * Builder for creating grading results for testing
 */
export class GradingResultBuilder {
  private gradingResult: Partial<GradingResult> = {
    status: 'FAILED',
    score: 0,
    maxScore: 10,
    testResults: [],
  };

  withStatus(status: 'PASSED' | 'FAILED'): this {
    this.gradingResult.status = status;
    return this;
  }

  withScore(score: number, maxScore: number): this {
    this.gradingResult.score = score;
    this.gradingResult.maxScore = maxScore;
    return this;
  }

  withExecutionTime(time: number): this {
    this.gradingResult.executionTime = time;
    return this;
  }

  withMemoryUsed(memory: number): this {
    this.gradingResult.memoryUsed = memory;
    return this;
  }

  withTestResult(testResult: {
    testCaseId: string;
    passed: boolean;
    input?: string;
    expectedOutput?: string;
    actualOutput?: string;
    executionTime?: number;
    memoryUsed?: number;
    error?: string;
  }): this {
    if (!this.gradingResult.testResults) {
      this.gradingResult.testResults = [];
    }
    this.gradingResult.testResults.push(testResult);
    return this;
  }

  asPassed(): this {
    this.gradingResult.status = 'PASSED';
    return this;
  }

  asFailed(): this {
    this.gradingResult.status = 'FAILED';
    return this;
  }

  build(): GradingResult {
    return {
      status: this.gradingResult.status as 'PASSED' | 'FAILED',
      score: this.gradingResult.score || 0,
      maxScore: this.gradingResult.maxScore || 10,
      executionTime: this.gradingResult.executionTime,
      memoryUsed: this.gradingResult.memoryUsed,
      testResults: this.gradingResult.testResults || [],
    };
  }
}

/**
 * Create a new GradingResultBuilder
 */
export function createGradingResultBuilder(): GradingResultBuilder {
  return new GradingResultBuilder();
}
