import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SheetsController } from './sheets.controller';
import { SheetsService } from './sheets.service';
import { Sheet } from './entities/sheet.entity';
import { Question } from '../questions/entities/question.entity';
import { TestCase } from '../questions/entities/test-case.entity';
import { MCQOption } from '../questions/entities/mcq-option.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sheet, Question, TestCase, MCQOption]),
  ],
  controllers: [SheetsController],
  providers: [SheetsService],
  exports: [SheetsService],
})
export class SheetsModule {}

