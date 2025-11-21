import {
  Submission,
  CreateSubmissionInput,
  GradingResult,
  SubmissionStatus,
} from "@/types";
import api from "@/lib/api";

// Helper to transform backend submission to frontend Submission
const transformSubmission = (backendSubmission: any): Submission => {
  return {
    id: backendSubmission.id,
    questionId: backendSubmission.questionId,
    sessionId: backendSubmission.sessionId,
    userId: backendSubmission.userId,
    code: backendSubmission.code,
    selectedOptionId: backendSubmission.selectedOptionId,
    answer: backendSubmission.answer,
    status: backendSubmission.status as SubmissionStatus,
    score: backendSubmission.score,
    maxScore: backendSubmission.maxScore,
    executionTime: backendSubmission.executionTime,
    memoryUsed: backendSubmission.memoryUsed,
    language: backendSubmission.language,
    attemptNumber: backendSubmission.attemptNumber,
    submittedAt: new Date(backendSubmission.submittedAt),
    testResults: backendSubmission.testResults?.map((tr: any) => ({
      testCaseId: tr.testCaseId,
      passed: tr.passed,
      input: tr.input,
      expectedOutput: tr.expectedOutput,
      actualOutput: tr.actualOutput,
      executionTime: tr.executionTime,
      memoryUsed: tr.memoryUsed,
      error: tr.error,
    })),
  };
};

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
    try {
      const response = await api.post<any>("/submissions", {
        questionId: input.questionId,
        sessionId: input.sessionId,
        code: input.code,
        selectedOptionId: input.selectedOptionId,
        answer: input.answer,
        language: input.language,
      });

      const result = response.data;
      return {
        submissionId: result.id,
        status: result.status as SubmissionStatus,
        testResults: result.testResults?.map((tr: any) => ({
          testCaseId: tr.testCaseId,
          passed: tr.passed,
          input: tr.input,
          expectedOutput: tr.expectedOutput,
          actualOutput: tr.actualOutput,
          executionTime: tr.executionTime,
          memoryUsed: tr.memoryUsed,
          error: tr.error,
        })),
        score: result.score,
        maxScore: result.maxScore,
        executionTime: result.executionTime,
        memoryUsed: result.memoryUsed,
      };
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to submit answer"
      );
    }
  }

  async getSubmissionsBySession(sessionId: string): Promise<Submission[]> {
    try {
      const response = await api.get<any[]>("/submissions", {
        params: { sessionId },
      });
      return response.data.map(transformSubmission);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch submissions"
      );
    }
  }

  async getSubmissionsByQuestion(questionId: string): Promise<Submission[]> {
    try {
      const response = await api.get<any[]>("/submissions", {
        params: { questionId },
      });
      return response.data.map(transformSubmission);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch submissions"
      );
    }
  }

  async getSubmissionById(id: string): Promise<Submission | null> {
    try {
      const response = await api.get<any>(`/submissions/${id}`);
      return transformSubmission(response.data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw new Error(
        error.response?.data?.message || "Failed to fetch submission"
      );
    }
  }

  async getUserSubmissions(userId: string): Promise<Submission[]> {
    // Backend doesn't have a direct endpoint for user submissions
    // We'll need to get all submissions and filter client-side
    // For now, return empty array or implement if backend adds this endpoint
    return [];
  }
}

export const submissionService = new SubmissionService();

