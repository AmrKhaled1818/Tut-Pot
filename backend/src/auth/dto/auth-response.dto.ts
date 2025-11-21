import { UserRole } from '../entities/user.entity';

export class AuthResponseDto {
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    avatar?: string;
    createdAt: Date;
  };
  token: string;
}

