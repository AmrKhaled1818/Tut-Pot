import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Course } from '../../courses/entities/course.entity';
import { Question } from '../../questions/entities/question.entity';
import { Session } from '../../sessions/entities/session.entity';

@Entity('sheets')
export class Sheet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column()
  courseId: string;

  @ManyToOne(() => Course, (course) => course.sheets)
  course: Course;

  @Column({ default: false })
  isPublic: boolean;

  @OneToMany(() => Question, (question) => question.sheet, { cascade: true })
  questions: Question[];

  @ManyToMany(() => Session, (session) => session.sheets)
  sessions: Session[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

