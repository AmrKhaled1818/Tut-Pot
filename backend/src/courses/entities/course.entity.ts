/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unused-vars */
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
import { User } from '../../auth/entities/user.entity';
import { Sheet } from '../../sheets/entities/sheet.entity';
import { Session } from '../../sessions/entities/session.entity';

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  code: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column()
  adminId: string;

  @ManyToOne(() => User)
  admin: User;

  @ManyToMany(() => User, (user) => user.enrolledCourses)
  enrolledUsers: User[];

  @OneToMany(() => Sheet, (sheet) => sheet.course)
  sheets: Sheet[];

  @OneToMany(() => Session, (session) => session.course)
  sessions: Session[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

