import { Injectable } from '@nestjs/common';
import { Question, QuestionType } from '../../questions/entities/question.entity';
import { TestCase } from '../../questions/entities/test-case.entity';
import { MCQOption } from '../../questions/entities/mcq-option.entity';
import { MCQGraderService } from './mcq-grader.service';
import { MockCodeRunnerService } from './code-runner/mock-code-runner.service';

export interface GradingResult {
  status: 'PASSED' | 'FAILED';
  score: number;
  maxScore: number;
  executionTime?: number;
  memoryUsed?: number;
  testResults: Array<{
    testCaseId: string;
    passed: boolean;
    input?: string;
    expectedOutput?: string;
    actualOutput?: string;
    executionTime?: number;
    memoryUsed?: number;
    error?: string;
  }>;
}

@Injectable()
export class GraderService {
  constructor(
    private mcqGrader: MCQGraderService,
    private codeRunner: MockCodeRunnerService,
  ) {}

  async grade(
    question: Question,
    code?: string,
    selectedOptionId?: string,
  ): Promise<GradingResult> {
    if (question.type === QuestionType.CODING && code) {
      return this.gradeCoding(question, code);
    } else if (question.type === QuestionType.MCQ && selectedOptionId) {
      return this.gradeMCQ(question, selectedOptionId);
    } else {
      throw new Error('Invalid submission: missing code or selected option');
    }
  }

  private async gradeCoding(
    question: Question,
    code: string,
  ): Promise<GradingResult> {
    const testCases = question.testCases || [];
    let totalScore = 0;
    let allPassed = true;
    const testResults: GradingResult['testResults'] = [];

    for (const testCase of testCases) {
      const executionResult = await this.codeRunner.executeCode(code, testCase);

      if (executionResult.passed) {
        totalScore += testCase.points;
      } else {
        allPassed = false;
      }

      testResults.push({
        testCaseId: testCase.id,
        passed: executionResult.passed,
        input: testCase.input,
        expectedOutput: testCase.expectedOutput,
        actualOutput: executionResult.actualOutput,
        executionTime: executionResult.executionTime,
        memoryUsed: executionResult.memoryUsed,
        error: executionResult.error,
      });
    }

    const maxExecutionTime = Math.max(
      ...testResults.map((tr) => tr.executionTime || 0),
    );
    const maxMemoryUsed = Math.max(
      ...testResults.map((tr) => tr.memoryUsed || 0),
    );

    return {
      status: allPassed ? 'PASSED' : 'FAILED',
      score: totalScore,
      maxScore: question.points,
      executionTime: maxExecutionTime,
      memoryUsed: maxMemoryUsed,
      testResults,
    };
  }

  private gradeMCQ(
    question: Question,
    selectedOptionId: string,
  ): GradingResult {
    const options = question.mcqOptions || [];
    const result = this.mcqGrader.grade(selectedOptionId, options);

    return {
      status: result.passed ? 'PASSED' : 'FAILED',
      score: result.score * question.points, // Scale by question points
      maxScore: question.points,
      testResults: [],
    };
  }
}

