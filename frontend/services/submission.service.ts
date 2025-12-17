import {
  Submission,
  CreateSubmissionInput,
  GradingResult,
  SubmissionStatus,
} from "@/types";
import api from "@/lib/api";

// Helper to transform backend submission to frontend Submission
const transformSubmission = (backendSubmission: any): Submission => {
  // Log if user data is missing
  if (!backendSubmission.user && backendSubmission.userId) {
    console.warn(`Submission ${backendSubmission.id} missing user data for userId: ${backendSubmission.userId}`);
  }
  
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
    // Include user information if available
    user: backendSubmission.user ? {
      id: backendSubmission.user.id,
      email: backendSubmission.user.email,
      name: backendSubmission.user.name,
      role: backendSubmission.user.role,
      avatar: backendSubmission.user.avatar,
      createdAt: backendSubmission.user.createdAt ? new Date(backendSubmission.user.createdAt) : new Date(),
    } : undefined,
  };
};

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

  async getAllSubmissions(): Promise<Submission[]> {
    try {
      const response = await api.get<any[]>("/submissions");
      return response.data.map(transformSubmission);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch submissions"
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

