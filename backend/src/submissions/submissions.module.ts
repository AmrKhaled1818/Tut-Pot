import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';
import { Submission } from './entities/submission.entity';
import { TestResult } from './entities/test-result.entity';
import { Question } from '../questions/entities/question.entity';
import { Session } from '../sessions/entities/session.entity';
import { GraderService } from './grader/grader.service';
import { MCQGraderService } from './grader/mcq-grader.service';
import { MockCodeRunnerService } from './grader/code-runner/mock-code-runner.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Submission, TestResult, Question, Session]),
  ],
  controllers: [SubmissionsController],
  providers: [
    SubmissionsService,
    GraderService,
    MCQGraderService,
    MockCodeRunnerService,
  ],
  exports: [SubmissionsService],
})
export class SubmissionsModule {}

