import { EntityManager } from 'typeorm';
import {
  Submission,
  SubmissionStatus,
} from '../../../src/submissions/entities/submission.entity';
import { EntityFactory, createEntityFactory } from './entity-factory';

/**
 * Builder for creating submissions with specific states
 */
export class SubmissionBuilder {
  private submissionData: Partial<Submission> = {};

  constructor(
    private entityManager: EntityManager,
    private entityFactory: EntityFactory,
  ) {}

  withQuestion(questionId: string): this {
    this.submissionData.questionId = questionId;
    return this;
  }

  withSession(sessionId: string): this {
    this.submissionData.sessionId = sessionId;
    return this;
  }

  withUser(userId: string): this {
    this.submissionData.userId = userId;
    return this;
  }

  withCode(code: string): this {
    this.submissionData.code = code;
    return this;
  }

  withSelectedOption(optionId: string): this {
    this.submissionData.selectedOptionId = optionId;
    return this;
  }

  withStatus(status: SubmissionStatus): this {
    this.submissionData.status = status;
    return this;
  }

  withScore(score: number, maxScore: number): this {
    this.submissionData.score = score;
    this.submissionData.maxScore = maxScore;
    return this;
  }

  withAttemptNumber(attemptNumber: number): this {
    this.submissionData.attemptNumber = attemptNumber;
    return this;
  }

  asPassed(): this {
    this.submissionData.status = SubmissionStatus.PASSED;
    return this;
  }

  asFailed(): this {
    this.submissionData.status = SubmissionStatus.FAILED;
    return this;
  }

  async build(): Promise<Submission> {
    if (
      !this.submissionData.questionId ||
      !this.submissionData.sessionId ||
      !this.submissionData.userId
    ) {
      throw new Error('Question, session, and user are required');
    }

    return this.entityFactory.createSubmission(
      this.submissionData.questionId,
      this.submissionData.sessionId,
      this.submissionData.userId,
      this.submissionData,
    );
  }
}

/**
 * Create SubmissionBuilder instance
 */
export function createSubmissionBuilder(
  entityManager: EntityManager,
): SubmissionBuilder {
  const entityFactory = createEntityFactory(entityManager);
  return new SubmissionBuilder(entityManager, entityFactory);
}
