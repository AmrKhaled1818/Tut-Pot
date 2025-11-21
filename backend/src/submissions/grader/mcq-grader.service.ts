import { Injectable } from '@nestjs/common';
import { MCQOption } from '../../questions/entities/mcq-option.entity';

@Injectable()
export class MCQGraderService {
  grade(
    selectedOptionId: string,
    options: MCQOption[],
  ): { passed: boolean; score: number; maxScore: number } {
    const selectedOption = options.find((opt) => opt.id === selectedOptionId);
    const passed = selectedOption?.isCorrect || false;
    const maxScore = 1; // Assuming MCQ questions are worth 1 point, adjust as needed

    return {
      passed,
      score: passed ? maxScore : 0,
      maxScore,
    };
  }
}

