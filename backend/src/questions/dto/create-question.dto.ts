import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsInt,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import {
  QuestionType,
  Difficulty,
  SupportedLanguage,
} from '../entities/question.entity';

export class TestCaseDto {
  @IsString()
  @IsNotEmpty()
  input: string;

  @IsString()
  @IsNotEmpty()
  expectedOutput: string;

  @IsOptional()
  isHidden?: boolean;

  @IsInt()
  @Min(0)
  @Transform(({ value }) => (value === null || value === undefined ? 0 : Number(value)))
  points: number;
}

export class MCQOptionDto {
  @IsString()
  @IsNotEmpty()
  text: string;

  @IsOptional()
  isCorrect?: boolean;
}

export class CreateQuestionDto {
  @IsString()
  @IsNotEmpty()
  sheetId: string;

  @IsEnum(QuestionType)
  @IsNotEmpty()
  type: QuestionType;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(Difficulty)
  @IsNotEmpty()
  difficulty: Difficulty;

  @IsInt()
  @IsNotEmpty()
  points: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @IsEnum(SupportedLanguage)
  @IsOptional()
  language?: SupportedLanguage;

  @IsString()
  @IsOptional()
  starterCode?: string;

  @IsString()
  @IsOptional()
  constraints?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TestCaseDto)
  @IsOptional()
  testCases?: TestCaseDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MCQOptionDto)
  @IsOptional()
  mcqOptions?: MCQOptionDto[];

  @IsArray()
  @IsOptional()
  examples?: Array<{
    input: string;
    output: string;
    explanation?: string;
  }>;
}

