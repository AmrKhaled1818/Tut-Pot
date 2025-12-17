import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import * as os from 'os';
import { User } from '../auth/entities/user.entity';
import { Course } from '../courses/entities/course.entity';
import { Sheet } from '../sheets/entities/sheet.entity';
import { Session } from '../sessions/entities/session.entity';
import { Question } from '../questions/entities/question.entity';
import { TestCase } from '../questions/entities/test-case.entity';
import { MCQOption } from '../questions/entities/mcq-option.entity';
import { Submission } from '../submissions/entities/submission.entity';
import { TestResult } from '../submissions/entities/test-result.entity';

export const getDatabaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => ({
  type: 'postgres',
  url: configService.get<string>('DATABASE_URL'), // Supabase connection string
  entities: [
    User,
    Course,
    Sheet,
    Session,
    Question,
    TestCase,
    MCQOption,
    Submission,
    TestResult,
  ],
  synchronize: configService.get<string>('NODE_ENV') !== 'production',
  logging: configService.get<string>('NODE_ENV') === 'development',
});


