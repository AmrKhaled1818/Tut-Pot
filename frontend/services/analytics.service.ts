import {
  ParticipationData,
  QuestionAnalytics,
  SessionAnalytics,
  SubmissionHeatmapData,
  TimeToSolveData,
  TopStudent,
} from "@/types";
import api from "@/lib/api";

class AnalyticsService {
  async getParticipationData(
    sessionId: string,
    days: number = 7
  ): Promise<ParticipationData[]> {
    // Backend doesn't have this endpoint yet, return empty array
    return [];
  }

  async getQuestionAnalytics(sessionId: string): Promise<QuestionAnalytics[]> {
    try {
      const response = await api.get<any[]>(`/analytics/sessions/${sessionId}/questions`);
      return response.data.map((qa: any) => ({
        questionId: qa.questionId,
        totalAttempts: qa.totalAttempts,
        correctAttempts: qa.correctAttempts,
        accuracy: qa.accuracy,
        averageTime: qa.averageTime,
        averageScore: qa.averageScore,
        difficultyScore: qa.difficultyScore,
      }));
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch question analytics"
      );
    }
  }

  async getSessionAnalytics(sessionId: string): Promise<SessionAnalytics> {
    try {
      const response = await api.get<any>(`/analytics/sessions/${sessionId}`);
      const questionAnalytics = await this.getQuestionAnalytics(sessionId);
      return {
        sessionId: response.data.sessionId,
        totalSubmissions: response.data.totalSubmissions,
        uniqueParticipants: response.data.uniqueParticipants,
        averageScore: response.data.averageScore,
        completionRate: response.data.completionRate,
        questionAnalytics,
      };
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch session analytics"
      );
    }
  }

  async getSubmissionHeatmap(
    sessionId: string
  ): Promise<SubmissionHeatmapData[]> {
    // Backend doesn't have this endpoint yet, return empty array
    return [];
  }

  async getTimeToSolveData(
    sessionId: string
  ): Promise<TimeToSolveData[]> {
    // Backend doesn't have this endpoint yet, return empty array
    return [];
  }

  async getTopStudents(sessionId: string, limit: number = 10): Promise<TopStudent[]> {
    // Backend doesn't have this endpoint yet, return empty array
    return [];
  }
}

export const analyticsService = new AnalyticsService();

