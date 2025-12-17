import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from './entities/question.entity';
import { TestCase } from './entities/test-case.entity';
import { MCQOption } from './entities/mcq-option.entity';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UserRole } from '../auth/entities/user.entity';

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
    // Validate and sanitize tags
    const sanitizedTags = this.sanitizeTags(createQuestionDto.tags || []);

    const question = this.questionRepository.create({
      sheetId: createQuestionDto.sheetId,
      type: createQuestionDto.type,
      title: createQuestionDto.title,
      description: createQuestionDto.description,
      difficulty: createQuestionDto.difficulty,
      points: createQuestionDto.points,
      tags: sanitizedTags,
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
    const query = this.questionRepository
      .createQueryBuilder('question')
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
    try {
      const question = await this.questionRepository.findOne({
        where: { id },
        relations: ['testCases', 'mcqOptions'],
      });

      if (!question) {
        throw new NotFoundException(`Question with ID ${id} not found`);
      }

      // Ensure question has an ID (safety)
      if (!question.id) {
        throw new InternalServerErrorException('Question ID is missing');
      }

      // Extract nested + special fields so we don't blindly assign them
      const {
        testCases,
        mcqOptions,
        examples,
        sheetId, // intentionally not updatable
        tags,
        ...basicFields
      } = updateDto;

      // Sanitize tags if provided
      const sanitizedTags = tags ? this.sanitizeTags(tags) : undefined;

      // Only update fields that are actually provided (excluding nested objects)
      Object.keys(basicFields).forEach((key) => {
        const value = (basicFields as any)[key];
        if (value !== undefined) {
          (question as any)[key] = value;
        }
      });

      // Handle tags update explicitly (sanitized)
      if (sanitizedTags !== undefined) {
        question.tags = sanitizedTags;
      }

      // Handle examples update explicitly
      if (examples !== undefined) {
        question.examples =
          Array.isArray(examples) && examples.length > 0
            ? examples
            : undefined;
      }

      // Save the question first to ensure it has a valid ID
      const savedQuestion = await this.questionRepository.save(question);
      const questionId = savedQuestion.id;

      // Handle test cases update
      if (testCases !== undefined) {
        // Delete existing test cases using the original question's relations
        if (question.testCases && question.testCases.length > 0) {
          await this.testCaseRepository.remove(question.testCases);
        }

        // Create new test cases
        if (Array.isArray(testCases) && testCases.length > 0) {
          const newTestCases = testCases.map((tc) =>
            this.testCaseRepository.create({
              questionId,
              input: tc.input,
              expectedOutput: tc.expectedOutput,
              isHidden: tc.isHidden ?? false,
              points: tc.points ?? 0,
            }),
          );
          await this.testCaseRepository.save(newTestCases);
        }
      }

      // Handle MCQ options update
      if (mcqOptions !== undefined) {
        // Delete existing MCQ options using the original question's relations
        if (question.mcqOptions && question.mcqOptions.length > 0) {
          await this.mcqOptionRepository.remove(question.mcqOptions);
        }

        // Create new MCQ options
        if (Array.isArray(mcqOptions) && mcqOptions.length > 0) {
          const newMcqOptions = mcqOptions.map((opt) =>
            this.mcqOptionRepository.create({
              questionId,
              text: opt.text,
              isCorrect: opt.isCorrect ?? false,
            }),
          );
          await this.mcqOptionRepository.save(newMcqOptions);
        }
      }

      return this.findOne(questionId);
    } catch (error) {
      console.error('Error updating question:', error);

      if (error instanceof NotFoundException) {
        throw error;
      }

      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      console.error('Error details:', {
        message: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
        updateDto,
      });

      throw new InternalServerErrorException(
        `Failed to update question: ${errorMessage}`,
      );
    }
  }

  async delete(id: string): Promise<void> {
    const result = await this.questionRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Question with ID ${id} not found`);
    }
  }

  /**
   * Sanitize tags by removing empty strings, trimming whitespace, and removing duplicates
   */
  private sanitizeTags(tags: string[]): string[] {
    if (!tags || tags.length === 0) {
      return [];
    }

    // Filter out empty/whitespace-only tags, trim, and remove duplicates
    const sanitized = tags
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    // Remove duplicates using Set
    return [...new Set(sanitized)];
  }
}
