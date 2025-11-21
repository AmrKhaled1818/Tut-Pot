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
    // Backend doesn't have this endpoint, return mock data for now
    const data: ParticipationData[] = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      data.push({
        date: date.toISOString().split("T")[0],
        submissions: Math.floor(Math.random() * 50) + 10,
        uniqueStudents: Math.floor(Math.random() * 30) + 5,
      });
    }
    return data;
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
    // Backend doesn't have this endpoint, return mock data
    const data: SubmissionHeatmapData[] = [];
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        data.push({
          hour,
          day,
          submissions: Math.floor(Math.random() * 20),
        });
      }
    }
    return data;
  }

  async getTimeToSolveData(
    sessionId: string
  ): Promise<TimeToSolveData[]> {
    // Backend doesn't have this endpoint, return mock data
    return [
      {
        questionId: "q-1",
        totalAttempts: 45,
        correctAttempts: 32,
        accuracy: 71.1,
        averageTime: 125.5,
        averageScore: 8.5,
        difficultyScore: 0.71,
      },
      {
        questionId: "q-2",
        totalAttempts: 48,
        correctAttempts: 42,
        accuracy: 87.5,
        averageTime: 45.2,
        averageScore: 4.8,
        difficultyScore: 0.875,
      },
      {
        questionId: "q-3",
        totalAttempts: 40,
        correctAttempts: 18,
        accuracy: 45.0,
        averageTime: 280.3,
        averageScore: 7.2,
        difficultyScore: 0.45,
      },
      {
        questionId: "q-8",
        totalAttempts: 38,
        correctAttempts: 25,
        accuracy: 65.8,
        averageTime: 195.2,
        averageScore: 13.2,
        difficultyScore: 0.658,
      },
      {
        questionId: "q-9",
        totalAttempts: 50,
        correctAttempts: 35,
        accuracy: 70.0,
        averageTime: 35.5,
        averageScore: 4.2,
        difficultyScore: 0.70,
      },
    ];
  }

  async getTimeToSolveData(
    sessionId: string
  ): Promise<TimeToSolveData[]> {
    // Backend doesn't have this endpoint, return mock data
    return [
      {
        questionId: "q-1",
        questionTitle: "Find Maximum Element",
        minTime: 45,
        maxTime: 320,
        avgTime: 125.5,
        medianTime: 115,
      },
      {
        questionId: "q-2",
        questionTitle: "Array Indexing",
        minTime: 15,
        maxTime: 90,
        avgTime: 45.2,
        medianTime: 42,
      },
      {
        questionId: "q-3",
        questionTitle: "Reverse Array",
        minTime: 120,
        maxTime: 600,
        avgTime: 280.3,
        medianTime: 265,
      },
      {
        questionId: "q-8",
        questionTitle: "Two Sum",
        minTime: 180,
        maxTime: 450,
        avgTime: 275.8,
        medianTime: 260,
      },
      {
        questionId: "q-9",
        questionTitle: "Time Complexity Analysis",
        minTime: 20,
        maxTime: 120,
        avgTime: 52.3,
        medianTime: 48,
      },
    ];
  }

  async getTopStudents(sessionId: string, limit: number = 10): Promise<TopStudent[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return [
      {
        userId: "student-1",
        name: "Alice Johnson",
        totalScore: 285,
        submissionsCount: 15,
        averageScore: 95.0,
      },
      {
        userId: "student-2",
        name: "Bob Smith",
        totalScore: 270,
        submissionsCount: 12,
        averageScore: 90.0,
      },
      {
        userId: "student-3",
        name: "Charlie Brown",
        totalScore: 255,
        submissionsCount: 14,
        averageScore: 85.0,
      },
      {
        userId: "student-4",
        name: "Diana Prince",
        totalScore: 240,
        submissionsCount: 13,
        averageScore: 80.0,
      },
      {
        userId: "student-5",
        name: "Eve Wilson",
        totalScore: 225,
        submissionsCount: 11,
        averageScore: 75.0,
      },
      {
        userId: "student-6",
        name: "Frank Miller",
        totalScore: 210,
        submissionsCount: 10,
        averageScore: 70.0,
      },
      {
        userId: "student-7",
        name: "Grace Lee",
        totalScore: 195,
        submissionsCount: 9,
        averageScore: 65.0,
      },
      {
        userId: "student-8",
        name: "Henry Davis",
        totalScore: 180,
        submissionsCount: 8,
        averageScore: 60.0,
      },
    ].slice(0, limit);
  }
}

export const analyticsService = new AnalyticsService();

