import { IsString, IsNotEmpty } from 'class-validator';

export class EnrollUserDto {
  @IsString()
  @IsNotEmpty()
  userId: string;
}

