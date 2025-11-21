import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from './entities/question.entity';
import { TestCase } from './entities/test-case.entity';
import { MCQOption } from './entities/mcq-option.entity';
import { CreateQuestionDto } from './dto/create-question.dto';
import { User, UserRole } from '../auth/entities/user.entity';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    @InjectRepository(TestCase)
    private testCaseRepository: Repository<TestCase>,
    @InjectRepository(MCQOption)
    private mcqOptionRepository: Repository<MCQOption>,
  ) {}

  async create(createQuestionDto: CreateQuestionDto): Promise<Question> {
    const question = this.questionRepository.create({
      sheetId: createQuestionDto.sheetId,
      type: createQuestionDto.type,
      title: createQuestionDto.title,
      description: createQuestionDto.description,
      difficulty: createQuestionDto.difficulty,
      points: createQuestionDto.points,
      tags: createQuestionDto.tags || [],
      language: createQuestionDto.language,
      starterCode: createQuestionDto.starterCode,
      constraints: createQuestionDto.constraints,
      examples: createQuestionDto.examples,
    });

    const savedQuestion = await this.questionRepository.save(question);

    // Create test cases if provided
    if (createQuestionDto.testCases && createQuestionDto.testCases.length > 0) {
      const testCases = createQuestionDto.testCases.map((tc) =>
        this.testCaseRepository.create({
          questionId: savedQuestion.id,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isHidden: tc.isHidden ?? false,
          points: tc.points,
        }),
      );
      await this.testCaseRepository.save(testCases);
    }

    // Create MCQ options if provided
    if (createQuestionDto.mcqOptions && createQuestionDto.mcqOptions.length > 0) {
      const mcqOptions = createQuestionDto.mcqOptions.map((opt) =>
        this.mcqOptionRepository.create({
          questionId: savedQuestion.id,
          text: opt.text,
          isCorrect: opt.isCorrect ?? false,
        }),
      );
      await this.mcqOptionRepository.save(mcqOptions);
    }

    return this.findOne(savedQuestion.id);
  }

  async findAll(sheetId?: string): Promise<Question[]> {
    const query = this.questionRepository.createQueryBuilder('question')
      .leftJoinAndSelect('question.testCases', 'testCase')
      .leftJoinAndSelect('question.mcqOptions', 'mcqOption');

    if (sheetId) {
      query.where('question.sheetId = :sheetId', { sheetId });
    }

    return query.getMany();
  }

  async findOne(id: string, userRole?: UserRole): Promise<Question> {
    const question = await this.questionRepository.findOne({
      where: { id },
      relations: ['sheet', 'testCases', 'mcqOptions'],
    });

    if (!question) {
      throw new NotFoundException(`Question with ID ${id} not found`);
    }

    // Hide hidden test cases for students
    if (userRole === UserRole.STUDENT && question.testCases) {
      question.testCases = question.testCases.filter((tc) => !tc.isHidden);
    }

    return question;
  }

  async update(
    id: string,
    updateDto: Partial<CreateQuestionDto>,
  ): Promise<Question> {
    const question = await this.questionRepository.findOne({ where: { id } });

    if (!question) {
      throw new NotFoundException(`Question with ID ${id} not found`);
    }

    Object.assign(question, updateDto);
    return this.questionRepository.save(question);
  }

  async delete(id: string): Promise<void> {
    const result = await this.questionRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Question with ID ${id} not found`);
    }
  }
}

