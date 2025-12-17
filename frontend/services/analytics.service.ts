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
    try {
      const response = await api.get<any[]>(
        `/analytics/sessions/${sessionId}/participation?days=${days}`
      );
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch participation data"
      );
    }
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
    try {
      const response = await api.get<any[]>(
        `/analytics/sessions/${sessionId}/heatmap`
      );
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch heatmap data"
      );
    }
  }

  async getTimeToSolveData(
    sessionId: string
  ): Promise<TimeToSolveData[]> {
    try {
      const response = await api.get<any[]>(
        `/analytics/sessions/${sessionId}/time-to-solve`
      );
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch time to solve data"
      );
    }
  }

  async getTopStudents(sessionId: string, limit: number = 10): Promise<TopStudent[]> {
    try {
      const response = await api.get<any[]>(
        `/analytics/sessions/${sessionId}/top-students?limit=${limit}`
      );
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch top students"
      );
    }
  }
}

export const analyticsService = new AnalyticsService();

