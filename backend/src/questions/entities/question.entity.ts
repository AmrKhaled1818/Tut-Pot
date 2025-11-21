import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { Sheet } from '../../sheets/entities/sheet.entity';
import { TestCase } from './test-case.entity';
import { MCQOption } from './mcq-option.entity';

export enum QuestionType {
  CODING = 'CODING',
  MCQ = 'MCQ',
  SHORT_ANSWER = 'SHORT_ANSWER',
  DIAGRAM = 'DIAGRAM',
}

export enum Difficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
}

export enum SupportedLanguage {
  PYTHON = 'python',
  CPP = 'cpp',
  JAVA = 'java',
}

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  sheetId: string;

  @ManyToOne(() => Sheet, (sheet) => sheet.questions)
  sheet: Sheet;

  @Column({
    type: 'enum',
    enum: QuestionType,
  })
  type: QuestionType;

  @Column()
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: Difficulty,
  })
  difficulty: Difficulty;

  @Column({ type: 'int' })
  points: number;

  @Column('simple-array', { nullable: true })
  tags?: string[];

  @Column({
    type: 'enum',
    enum: SupportedLanguage,
    nullable: true,
  })
  language?: SupportedLanguage;

  @Column({ type: 'text', nullable: true })
  starterCode?: string;

  @Column({ type: 'text', nullable: true })
  constraints?: string;

  @Column('json', { nullable: true })
  examples?: Array<{
    input: string;
    output: string;
    explanation?: string;
  }>;

  @OneToMany(() => TestCase, (testCase) => testCase.question, { cascade: true })
  testCases: TestCase[];

  @OneToMany(() => MCQOption, (option) => option.question, { cascade: true })
  mcqOptions: MCQOption[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

