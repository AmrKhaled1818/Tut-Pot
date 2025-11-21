import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionsController } from './questions.controller';
import { QuestionsService } from './questions.service';
import { Question } from './entities/question.entity';
import { TestCase } from './entities/test-case.entity';
import { MCQOption } from './entities/mcq-option.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Question, TestCase, MCQOption]),
  ],
  controllers: [QuestionsController],
  providers: [QuestionsService],
  exports: [QuestionsService],
})
export class QuestionsModule {}

