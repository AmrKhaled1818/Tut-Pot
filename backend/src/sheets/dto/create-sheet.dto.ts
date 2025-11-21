import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class CreateSheetDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsNotEmpty()
  courseId: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;
}

