import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { Question } from '../../questions/entities/question.entity';
import { Session } from '../../sessions/entities/session.entity';
import { User } from '../../auth/entities/user.entity';
import { TestResult } from './test-result.entity';

export enum SubmissionStatus {
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  PENDING = 'PENDING',
}

@Entity('submissions')
export class Submission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  questionId: string;

  @ManyToOne(() => Question)
  question: Question;

  @Column()
  sessionId: string;

  @ManyToOne(() => Session, (session) => session.submissions)
  session: Session;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  user: User;

  @Column({ type: 'text', nullable: true })
  code?: string;

  @Column({ nullable: true })
  selectedOptionId?: string;

  @Column({ type: 'text', nullable: true })
  answer?: string;

  @Column({
    type: 'enum',
    enum: SubmissionStatus,
    default: SubmissionStatus.PENDING,
  })
  status: SubmissionStatus;

  @Column({ type: 'int', default: 0 })
  score: number;

  @Column({ type: 'int' })
  maxScore: number;

  @Column({ type: 'float', nullable: true })
  executionTime?: number;

  @Column({ type: 'int', nullable: true })
  memoryUsed?: number;

  @Column({ nullable: true })
  language?: string;

  @Column({ type: 'int', default: 1 })
  attemptNumber: number;

  @OneToMany(() => TestResult, (testResult) => testResult.submission, {
    cascade: true,
  })
  testResults: TestResult[];

  @CreateDateColumn()
  submittedAt: Date;
}

