import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
} from 'typeorm';
import { Submission } from './submission.entity';
import { TestCase } from '../../questions/entities/test-case.entity';

@Entity('test_results')
export class TestResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  submissionId: string;

  @ManyToOne(() => Submission, (submission) => submission.testResults, {
    onDelete: 'CASCADE',
  })
  submission: Submission;

  @Column()
  testCaseId: string;

  @ManyToOne(() => TestCase)
  testCase: TestCase;

  @Column({ default: false })
  passed: boolean;

  @Column({ type: 'text', nullable: true })
  input?: string;

  @Column({ type: 'text', nullable: true })
  expectedOutput?: string;

  @Column({ type: 'text', nullable: true })
  actualOutput?: string;

  @Column({ type: 'float', nullable: true })
  executionTime?: number;

  @Column({ type: 'int', nullable: true })
  memoryUsed?: number;

  @Column({ type: 'text', nullable: true })
  error?: string;
}

