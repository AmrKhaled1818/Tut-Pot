import { JwtModuleOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';

export const getJwtConfig = (
  configService: ConfigService,
): JwtModuleOptions => {
  const expiresIn = configService.get<string>('JWT_EXPIRES_IN') || '7d';
  return {
    secret: configService.get<string>('JWT_SECRET', 'your-secret-key'),
    signOptions: {
      expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
    },
  };
};

