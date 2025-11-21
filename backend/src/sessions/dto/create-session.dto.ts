import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  IsInt,
  IsArray,
  IsEnum,
} from 'class-validator';
import { SessionStatus } from '../entities/session.entity';

export class CreateSessionDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsNotEmpty()
  courseId: string;

  @IsArray()
  @IsString({ each: true })
  sheetIds: string[];

  @IsDateString()
  @IsNotEmpty()
  opensAt: string;

  @IsDateString()
  @IsNotEmpty()
  closesAt: string;

  @IsInt()
  @IsOptional()
  timeLimitMinutes?: number;

  @IsInt()
  @IsOptional()
  maxAttempts?: number;

  @IsInt()
  @IsOptional()
  maxParticipants?: number;

  @IsString()
  @IsOptional()
  passcode?: string;

  @IsInt()
  @IsOptional()
  xpReward?: number;

  @IsString()
  @IsOptional()
  rules?: string;
}

