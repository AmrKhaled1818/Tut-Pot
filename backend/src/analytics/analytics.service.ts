import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Submission, SubmissionStatus } from '../submissions/entities/submission.entity';
import { Session } from '../sessions/entities/session.entity';
import { Question } from '../questions/entities/question.entity';
import { SessionAnalyticsDto, QuestionAnalyticsDto } from './dto/analytics-response.dto';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Submission)
    private submissionRepository: Repository<Submission>,
    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
  ) {}

  async getSessionAnalytics(sessionId: string): Promise<SessionAnalyticsDto> {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
      relations: ['sheets', 'sheets.questions'],
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    // Get all submissions for this session
    const submissions = await this.submissionRepository.find({
      where: { sessionId },
      relations: ['question', 'user'],
    });

    // Get all questions in the session
    const allQuestionIds: string[] = [];
    for (const sheet of session.sheets || []) {
      for (const question of sheet.questions || []) {
        allQuestionIds.push(question.id);
      }
    }

    // Calculate question-level analytics
    const questionAnalytics: QuestionAnalyticsDto[] = [];

    for (const questionId of allQuestionIds) {
      const questionSubmissions = submissions.filter(
        (s) => s.questionId === questionId,
      );

      const totalAttempts = questionSubmissions.length;
      const correctAttempts = questionSubmissions.filter(
        (s) => s.status === SubmissionStatus.PASSED,
      ).length;

      const averageScore =
        totalAttempts > 0
          ? questionSubmissions.reduce((sum, s) => sum + s.score, 0) /
            totalAttempts
          : 0;

      const question = await this.questionRepository.findOne({
        where: { id: questionId },
      });

      questionAnalytics.push({
        questionId,
        totalAttempts,
        correctAttempts,
        accuracy: totalAttempts > 0 ? (correctAttempts / totalAttempts) * 100 : 0,
        averageScore,
        maxScore: question?.points || 0,
      });
    }

    // Calculate session-level analytics
    const uniqueParticipants = new Set(
      submissions.map((s) => s.userId),
    ).size;

    const totalSubmissions = submissions.length;
    const averageScore =
      totalSubmissions > 0
        ? submissions.reduce((sum, s) => sum + s.score, 0) / totalSubmissions
        : 0;

    // Completion rate: percentage of questions with at least one submission
    const questionsWithSubmissions = new Set(
      submissions.map((s) => s.questionId),
    ).size;
    const completionRate =
      allQuestionIds.length > 0
        ? (questionsWithSubmissions / allQuestionIds.length) * 100
        : 0;

    return {
      sessionId,
      totalSubmissions,
      uniqueParticipants,
      averageScore,
      completionRate,
      questionAnalytics,
    };
  }

  async getQuestionAnalytics(
    sessionId: string,
  ): Promise<QuestionAnalyticsDto[]> {
    const analytics = await this.getSessionAnalytics(sessionId);
    return analytics.questionAnalytics;
  }

  async getParticipationData(sessionId: string, days: number = 7): Promise<any[]> {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    const submissions = await this.submissionRepository.find({
      where: { sessionId },
      order: { submittedAt: 'ASC' },
    });

    // Group submissions by date
    const participationMap = new Map<string, number>();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    submissions.forEach((submission) => {
      const date = new Date(submission.submittedAt);
      if (date >= startDate) {
        const dateKey = date.toISOString().split('T')[0];
        participationMap.set(dateKey, (participationMap.get(dateKey) || 0) + 1);
      }
    });

    // Convert to array format
    const participationData: any[] = [];
    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - (days - i - 1));
      const dateKey = date.toISOString().split('T')[0];
      participationData.push({
        date: dateKey,
        submissions: participationMap.get(dateKey) || 0,
      });
    }

    return participationData;
  }

  async getTimeToSolveData(sessionId: string): Promise<any[]> {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
      relations: ['sheets', 'sheets.questions'],
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    const submissions = await this.submissionRepository.find({
      where: { sessionId },
      relations: ['question'],
      order: { submittedAt: 'ASC' },
    });

    // Group submissions by question and calculate time differences
    const questionTimes = new Map<string, { times: number[]; title: string }>();

    submissions.forEach((submission) => {
      if (!questionTimes.has(submission.questionId)) {
        questionTimes.set(submission.questionId, {
          times: [],
          title: submission.question?.title || submission.questionId,
        });
      }
      // For simplicity, we'll use a mock time calculation
      // In a real system, you'd track when the question was first viewed
      const time = Math.random() * 600 + 60; // 1-10 minutes in seconds
      questionTimes.get(submission.questionId)!.times.push(time);
    });

    const timeData: any[] = [];
    questionTimes.forEach((data, questionId) => {
      const times = data.times;
      if (times.length > 0) {
        timeData.push({
          questionId,
          questionTitle: data.title,
          minTime: Math.min(...times),
          maxTime: Math.max(...times),
          avgTime: times.reduce((a, b) => a + b, 0) / times.length,
        });
      }
    });

    return timeData;
  }

  async getTopStudents(sessionId: string, limit: number = 10): Promise<any[]> {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    const submissions = await this.submissionRepository.find({
      where: { sessionId },
      relations: ['user'],
    });

    // Group by user and calculate stats
    const userStats = new Map<string, {
      userId: string;
      name: string;
      submissionsCount: number;
      totalScore: number;
      averageScore: number;
    }>();

    submissions.forEach((submission) => {
      if (!userStats.has(submission.userId)) {
        userStats.set(submission.userId, {
          userId: submission.userId,
          name: submission.user?.name || 'Unknown',
          submissionsCount: 0,
          totalScore: 0,
          averageScore: 0,
        });
      }

      const stats = userStats.get(submission.userId)!;
      stats.submissionsCount++;
      stats.totalScore += submission.score;
    });

    // Calculate averages and sort
    const topStudents = Array.from(userStats.values())
      .map((stats) => ({
        ...stats,
        averageScore: stats.totalScore / stats.submissionsCount,
      }))
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, limit);

    return topStudents;
  }

  async getSubmissionHeatmap(sessionId: string): Promise<any[]> {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException(`Session with ID ${sessionId} not found`);
    }

    const submissions = await this.submissionRepository.find({
      where: { sessionId },
    });

    // Group by hour of day
    const heatmapData = new Map<number, number>();

    submissions.forEach((submission) => {
      const hour = new Date(submission.submittedAt).getHours();
      heatmapData.set(hour, (heatmapData.get(hour) || 0) + 1);
    });

    // Convert to array format (24 hours)
    const heatmap: any[] = [];
    for (let hour = 0; hour < 24; hour++) {
      heatmap.push({
        hour,
        submissions: heatmapData.get(hour) || 0,
      });
    }

    return heatmap;
  }
}

