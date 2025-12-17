import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sheet } from './entities/sheet.entity';
import { Question } from '../questions/entities/question.entity';
import { TestCase } from '../questions/entities/test-case.entity';
import { MCQOption } from '../questions/entities/mcq-option.entity';
import { CreateSheetDto } from './dto/create-sheet.dto';

@Injectable()
export class SheetsService {
  constructor(
    @InjectRepository(Sheet)
    private sheetRepository: Repository<Sheet>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    @InjectRepository(TestCase)
    private testCaseRepository: Repository<TestCase>,
    @InjectRepository(MCQOption)
    private mcqOptionRepository: Repository<MCQOption>,
  ) {}

  async create(createSheetDto: CreateSheetDto): Promise<Sheet> {
    const sheet = this.sheetRepository.create({
      ...createSheetDto,
      isPublic: createSheetDto.isPublic ?? false,
    });

    return this.sheetRepository.save(sheet);
  }

  async findAll(courseId?: string): Promise<Sheet[]> {
    const query = this.sheetRepository.createQueryBuilder('sheet')
      .leftJoinAndSelect('sheet.questions', 'question')
      .leftJoinAndSelect('sheet.course', 'course');

    if (courseId) {
      query.where('sheet.courseId = :courseId', { courseId });
    }

    return query.getMany();
  }

  async findOne(id: string): Promise<Sheet> {
    const sheet = await this.sheetRepository.findOne({
      where: { id },
      relations: ['course', 'questions', 'questions.testCases', 'questions.mcqOptions'],
    });

    if (!sheet) {
      throw new NotFoundException(`Sheet with ID ${id} not found`);
    }

    return sheet;
  }

  async update(id: string, updateSheetDto: Partial<CreateSheetDto>): Promise<Sheet> {
    const sheet = await this.sheetRepository.findOne({ where: { id } });

    if (!sheet) {
      throw new NotFoundException(`Sheet with ID ${id} not found`);
    }

    // Only update fields that are provided (not undefined)
    if (updateSheetDto.title !== undefined) {
      sheet.title = updateSheetDto.title;
    }
    if (updateSheetDto.description !== undefined) {
      sheet.description = updateSheetDto.description;
    }
    if (updateSheetDto.isPublic !== undefined) {
      sheet.isPublic = updateSheetDto.isPublic;
    }
    // Don't allow updating courseId through this endpoint
    // if (updateSheetDto.courseId !== undefined) {
    //   sheet.courseId = updateSheetDto.courseId;
    // }

    await this.sheetRepository.save(sheet);

    return this.findOne(id);
  }

  async delete(id: string): Promise<void> {
    // Load sheet with relationships to enable cascade delete
    const sheet = await this.sheetRepository.findOne({
      where: { id },
      relations: ['questions'],
    });
    if (!sheet) {
      throw new NotFoundException(`Sheet with ID ${id} not found`);
    }

    await this.sheetRepository.remove(sheet);
  }

  async clone(id: string, newTitle?: string): Promise<Sheet> {
    const originalSheet = await this.findOne(id);

    // Create new sheet
    const newSheet = this.sheetRepository.create({
      title: newTitle || `${originalSheet.title} (Copy)`,
      description: originalSheet.description,
      courseId: originalSheet.courseId,
      isPublic: originalSheet.isPublic,
    });

    const savedSheet = await this.sheetRepository.save(newSheet);

    // Clone all questions with their test cases and MCQ options
    for (const question of originalSheet.questions) {
      const newQuestion = this.questionRepository.create({
        sheetId: savedSheet.id,
        type: question.type,
        title: question.title,
        description: question.description,
        difficulty: question.difficulty,
        points: question.points,
        tags: question.tags,
        language: question.language,
        starterCode: question.starterCode,
        constraints: question.constraints,
        examples: question.examples,
      });

      const savedQuestion = await this.questionRepository.save(newQuestion);

      // Clone test cases
      if (question.testCases && question.testCases.length > 0) {
        const testCases = question.testCases.map((tc) =>
          this.testCaseRepository.create({
            questionId: savedQuestion.id,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            isHidden: tc.isHidden,
            points: tc.points,
          }),
        );
        await this.testCaseRepository.save(testCases);
      }

      // Clone MCQ options
      if (question.mcqOptions && question.mcqOptions.length > 0) {
        const mcqOptions = question.mcqOptions.map((opt) =>
          this.mcqOptionRepository.create({
            questionId: savedQuestion.id,
            text: opt.text,
            isCorrect: opt.isCorrect,
          }),
        );
        await this.mcqOptionRepository.save(mcqOptions);
      }
    }

    return this.findOne(savedSheet.id);
  }
}

