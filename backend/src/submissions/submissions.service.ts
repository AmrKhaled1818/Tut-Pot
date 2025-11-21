import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Submission, SubmissionStatus } from './entities/submission.entity';
import { TestResult } from './entities/test-result.entity';
import { Question } from '../questions/entities/question.entity';
import { Session, SessionStatus } from '../sessions/entities/session.entity';
import { GraderService } from './grader/grader.service';
import { SubmitAnswerDto } from './dto/submit-answer.dto';

@Injectable()
export class SubmissionsService {
  constructor(
    @InjectRepository(Submission)
    private submissionRepository: Repository<Submission>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,
    @InjectRepository(TestResult)
    private testResultRepository: Repository<TestResult>,
    private graderService: GraderService,
  ) {}

  async submit(
    submitDto: SubmitAnswerDto,
    userId: string,
  ): Promise<Submission> {
    // Validate question exists
    const question = await this.questionRepository.findOne({
      where: { id: submitDto.questionId },
      relations: ['testCases', 'mcqOptions'],
    });

    if (!question) {
      throw new NotFoundException('Question not found');
    }

    // Validate session exists and is active
    const session = await this.sessionRepository.findOne({
      where: { id: submitDto.sessionId },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    if (session.status !== SessionStatus.ACTIVE) {
      throw new BadRequestException('Session is not active');
    }

    // Check max attempts
    const previousSubmissions = await this.submissionRepository.find({
      where: {
        questionId: submitDto.questionId,
        sessionId: submitDto.sessionId,
        userId,
      },
    });

    if (
      session.maxAttempts &&
      previousSubmissions.length >= session.maxAttempts
    ) {
      throw new BadRequestException('Maximum attempts reached');
    }

    // Grade the submission
    const gradingResult = await this.graderService.grade(
      question,
      submitDto.code,
      submitDto.selectedOptionId,
    );

    // Create submission
    const submission = this.submissionRepository.create({
      questionId: submitDto.questionId,
      sessionId: submitDto.sessionId,
      userId,
      code: submitDto.code,
      selectedOptionId: submitDto.selectedOptionId,
      answer: submitDto.answer,
      status:
        gradingResult.status === 'PASSED'
          ? SubmissionStatus.PASSED
          : SubmissionStatus.FAILED,
      score: gradingResult.score,
      maxScore: gradingResult.maxScore,
      executionTime: gradingResult.executionTime,
      memoryUsed: gradingResult.memoryUsed,
      language: submitDto.language,
      attemptNumber: previousSubmissions.length + 1,
    });

    const savedSubmission = await this.submissionRepository.save(submission);

    // Save test results
    if (gradingResult.testResults.length > 0) {
      const testResults = gradingResult.testResults.map((tr) =>
        this.testResultRepository.create({
          submissionId: savedSubmission.id,
          testCaseId: tr.testCaseId,
          passed: tr.passed,
          input: tr.input,
          expectedOutput: tr.expectedOutput,
          actualOutput: tr.actualOutput,
          executionTime: tr.executionTime,
          memoryUsed: tr.memoryUsed,
          error: tr.error,
        }),
      );
      await this.testResultRepository.save(testResults);
    }

    return this.findOne(savedSubmission.id);
  }

  async findAll(
    sessionId?: string,
    questionId?: string,
    userId?: string,
  ): Promise<Submission[]> {
    const query = this.submissionRepository.createQueryBuilder('submission')
      .leftJoinAndSelect('submission.question', 'question')
      .leftJoinAndSelect('submission.session', 'session')
      .leftJoinAndSelect('submission.user', 'user')
      .leftJoinAndSelect('submission.testResults', 'testResult');

    if (sessionId) {
      query.where('submission.sessionId = :sessionId', { sessionId });
    }

    if (questionId) {
      query.andWhere('submission.questionId = :questionId', { questionId });
    }

    if (userId) {
      query.andWhere('submission.userId = :userId', { userId });
    }

    return query.getMany();
  }

  async findOne(id: string): Promise<Submission> {
    const submission = await this.submissionRepository.findOne({
      where: { id },
      relations: [
        'question',
        'session',
        'user',
        'testResults',
        'testResults.testCase',
      ],
    });

    if (!submission) {
      throw new NotFoundException(`Submission with ID ${id} not found`);
    }

    return submission;
  }
}

