export class QuestionAnalyticsDto {
  questionId: string;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  averageScore: number;
  maxScore: number;
}

export class SessionAnalyticsDto {
  sessionId: string;
  totalSubmissions: number;
  uniqueParticipants: number;
  averageScore: number;
  completionRate: number;
  questionAnalytics: QuestionAnalyticsDto[];
}

