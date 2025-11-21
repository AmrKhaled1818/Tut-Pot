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
}

