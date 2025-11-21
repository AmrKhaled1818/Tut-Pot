import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
} from 'typeorm';
import { Question } from './question.entity';

@Entity('mcq_options')
export class MCQOption {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  questionId: string;

  @ManyToOne(() => Question, (question) => question.mcqOptions, {
    onDelete: 'CASCADE',
  })
  question: Question;

  @Column({ type: 'text' })
  text: string;

  @Column({ default: false })
  isCorrect: boolean;
}

