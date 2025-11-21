import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  ManyToMany,
  JoinTable,
  OneToMany,
} from 'typeorm';
import { Course } from '../../courses/entities/course.entity';
import { Sheet } from '../../sheets/entities/sheet.entity';
import { Submission } from '../../submissions/entities/submission.entity';

export enum SessionStatus {
  DRAFT = 'DRAFT',
  UPCOMING = 'UPCOMING',
  ACTIVE = 'ACTIVE',
  CLOSED = 'CLOSED',
}

@Entity('sessions')
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column()
  courseId: string;

  @ManyToOne(() => Course, (course) => course.sessions)
  course: Course;

  @Column({
    type: 'enum',
    enum: SessionStatus,
    default: SessionStatus.DRAFT,
  })
  status: SessionStatus;

  @Column({ type: 'timestamp' })
  opensAt: Date;

  @Column({ type: 'timestamp' })
  closesAt: Date;

  @Column({ type: 'int', nullable: true })
  timeLimitMinutes?: number;

  @Column({ type: 'int', nullable: true })
  maxAttempts?: number;

  @Column({ type: 'int', nullable: true })
  maxParticipants?: number;

  @Column({ nullable: true })
  passcode?: string;

  @Column({ type: 'int', default: 0 })
  xpReward: number;

  @Column({ type: 'text', nullable: true })
  rules?: string;

  @ManyToMany(() => Sheet, (sheet) => sheet.sessions)
  @JoinTable({
    name: 'session_sheets',
    joinColumn: { name: 'sessionId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'sheetId', referencedColumnName: 'id' },
  })
  sheets: Sheet[];

  @OneToMany(() => Submission, (submission) => submission.session)
  submissions: Submission[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

