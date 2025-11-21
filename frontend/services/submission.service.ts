import {
  Submission,
  CreateSubmissionInput,
  GradingResult,
  SubmissionStatus,
} from "@/types";
import { questionService } from "./question.service";

// Mock submissions data - Enhanced with comprehensive test data
const mockSubmissions: Submission[] = [
  {
    id: "sub-1",
    questionId: "q-1",
    sessionId: "session-1",
    userId: "student-1",
    code: "def find_max(arr):\n    return max(arr)",
    status: SubmissionStatus.PASSED,
    score: 10,
    maxScore: 10,
    executionTime: 0.05,
    memoryUsed: 1024,
    language: "python",
    attemptNumber: 1,
    submittedAt: new Date("2024-12-01T10:30:00"),
    testResults: [
      {
        testCaseId: "tc-1",
        passed: true,
        input: "[1, 5, 3, 9, 2]",
        expectedOutput: "9",
        actualOutput: "9",
        executionTime: 0.01,
        memoryUsed: 256,
      },
      {
        testCaseId: "tc-2",
        passed: true,
        input: "[-10, -5, -1]",
        expectedOutput: "-1",
        actualOutput: "-1",
        executionTime: 0.01,
        memoryUsed: 256,
      },
      {
        testCaseId: "tc-3",
        passed: true,
        input: "[100, 50, 75, 25]",
        expectedOutput: "100",
        actualOutput: "100",
        executionTime: 0.01,
        memoryUsed: 256,
      },
    ],
  },
  {
    id: "sub-2",
    questionId: "q-2",
    sessionId: "session-1",
    userId: "student-1",
    selectedOptionId: "opt-1",
    status: SubmissionStatus.PASSED,
    score: 5,
    maxScore: 5,
    language: "python",
    attemptNumber: 1,
    submittedAt: new Date("2024-12-01T10:35:00"),
  },
  {
    id: "sub-3",
    questionId: "q-3",
    sessionId: "session-1",
    userId: "student-1",
    code: "def reverse_array(arr):\n    arr.reverse()\n    return arr",
    status: SubmissionStatus.PASSED,
    score: 15,
    maxScore: 15,
    executionTime: 0.03,
    memoryUsed: 512,
    language: "python",
    attemptNumber: 1,
    submittedAt: new Date("2024-12-01T11:00:00"),
    testResults: [
      {
        testCaseId: "tc-4",
        passed: true,
        input: "[1, 2, 3, 4, 5]",
        expectedOutput: "[5, 4, 3, 2, 1]",
        actualOutput: "[5, 4, 3, 2, 1]",
        executionTime: 0.01,
        memoryUsed: 256,
      },
      {
        testCaseId: "tc-5",
        passed: true,
        input: "['a', 'b', 'c']",
        expectedOutput: "['c', 'b', 'a']",
        actualOutput: "['c', 'b', 'a']",
        executionTime: 0.01,
        memoryUsed: 256,
      },
    ],
  },
  {
    id: "sub-4",
    questionId: "q-1",
    sessionId: "session-1",
    userId: "student-2",
    code: "def find_max(arr):\n    max_val = arr[0]\n    for num in arr:\n        if num > max_val:\n            max_val = num\n    return max_val",
    status: SubmissionStatus.PASSED,
    score: 10,
    maxScore: 10,
    executionTime: 0.08,
    memoryUsed: 512,
    language: "python",
    attemptNumber: 1,
    submittedAt: new Date("2024-12-01T14:20:00"),
    testResults: [
      {
        testCaseId: "tc-1",
        passed: true,
        input: "[1, 5, 3, 9, 2]",
        expectedOutput: "9",
        actualOutput: "9",
        executionTime: 0.02,
        memoryUsed: 256,
      },
      {
        testCaseId: "tc-2",
        passed: true,
        input: "[-10, -5, -1]",
        expectedOutput: "-1",
        actualOutput: "-1",
        executionTime: 0.02,
        memoryUsed: 256,
      },
      {
        testCaseId: "tc-3",
        passed: true,
        input: "[100, 50, 75, 25]",
        expectedOutput: "100",
        actualOutput: "100",
        executionTime: 0.02,
        memoryUsed: 256,
      },
    ],
  },
  {
    id: "sub-5",
    questionId: "q-3",
    sessionId: "session-1",
    userId: "student-2",
    code: "def reverse_array(arr):\n    return arr[::-1]",
    status: SubmissionStatus.FAILED,
    score: 5,
    maxScore: 15,
    executionTime: 0.04,
    memoryUsed: 512,
    language: "python",
    attemptNumber: 1,
    submittedAt: new Date("2024-12-01T15:10:00"),
    testResults: [
      {
        testCaseId: "tc-4",
        passed: true,
        input: "[1, 2, 3, 4, 5]",
        expectedOutput: "[5, 4, 3, 2, 1]",
        actualOutput: "[5, 4, 3, 2, 1]",
        executionTime: 0.01,
        memoryUsed: 256,
      },
      {
        testCaseId: "tc-5",
        passed: false,
        input: "['a', 'b', 'c']",
        expectedOutput: "['c', 'b', 'a']",
        actualOutput: "['a', 'b', 'c']",
        executionTime: 0.01,
        memoryUsed: 256,
        error: "Test failed: Expected ['c', 'b', 'a'] but got ['a', 'b', 'c']",
      },
    ],
  },
];

class SubmissionService {
  async createSubmission(input: CreateSubmissionInput): Promise<GradingResult> {
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate grading time

    const question = await questionService.getQuestionById(input.questionId);
    if (!question) throw new Error("Question not found");

    let status = SubmissionStatus.PASSED;
    let score = 0;
    const maxScore = question.points;
    const testResults: GradingResult["testResults"] = [];

    // Mock grading logic
    if (question.type === "CODING" && input.code) {
      // Simulate test case execution
      for (const testCase of question.testCases || []) {
        // Mock: random pass/fail for demonstration
        const passed = Math.random() > 0.3; // 70% pass rate
        if (!passed) status = SubmissionStatus.FAILED;

        testResults.push({
          testCaseId: testCase.id,
          passed,
          input: testCase.input,
          expectedOutput: testCase.expectedOutput,
          actualOutput: passed ? testCase.expectedOutput : "Wrong output",
          executionTime: 0.01 + Math.random() * 0.05,
          memoryUsed: 256 + Math.random() * 512,
        });

        if (passed) {
          score += testCase.points;
        }
      }
    } else if (question.type === "MCQ" && input.selectedOptionId) {
      const selectedOption = question.mcqOptions?.find(
        (opt) => opt.id === input.selectedOptionId
      );
      const passed = selectedOption?.isCorrect || false;
      status = passed ? SubmissionStatus.PASSED : SubmissionStatus.FAILED;
      score = passed ? maxScore : 0;
    }

    const submission: Submission = {
      id: `sub-${Date.now()}`,
      questionId: input.questionId,
      sessionId: input.sessionId,
      userId: "student-1", // Should come from auth context
      code: input.code,
      selectedOptionId: input.selectedOptionId,
      answer: input.answer,
      status,
      testResults,
      score,
      maxScore,
      executionTime: testResults.reduce((sum, t) => sum + (t.executionTime || 0), 0),
      memoryUsed: Math.max(...testResults.map((t) => t.memoryUsed || 0)),
      language: input.language,
      attemptNumber: 1, // Should be calculated
      submittedAt: new Date(),
    };

    mockSubmissions.push(submission);

    return {
      submissionId: submission.id,
      status,
      testResults,
      score,
      maxScore,
      executionTime: submission.executionTime,
      memoryUsed: submission.memoryUsed,
    };
  }

  async getSubmissionsBySession(sessionId: string): Promise<Submission[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockSubmissions.filter((s) => s.sessionId === sessionId);
  }

  async getSubmissionsByQuestion(questionId: string): Promise<Submission[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockSubmissions.filter((s) => s.questionId === questionId);
  }

  async getSubmissionById(id: string): Promise<Submission | null> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const submission = mockSubmissions.find((s) => s.id === id);
    if (!submission) return null;

    const question = await questionService.getQuestionById(submission.questionId);
    return {
      ...submission,
      question: question || undefined,
    };
  }

  async getUserSubmissions(userId: string): Promise<Submission[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockSubmissions.filter((s) => s.userId === userId);
  }
}

export const submissionService = new SubmissionService();

