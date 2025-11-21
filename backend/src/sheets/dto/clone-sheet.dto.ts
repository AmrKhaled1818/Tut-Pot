import { IsString, IsOptional } from 'class-validator';

export class CloneSheetDto {
  @IsString()
  @IsOptional()
  title?: string;
}

