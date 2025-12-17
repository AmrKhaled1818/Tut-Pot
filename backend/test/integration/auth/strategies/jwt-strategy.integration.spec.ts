/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from '../../../../src/auth/strategies/jwt.strategy';
import { User, UserRole } from '../../../../src/auth/entities/user.entity';
import { DatabaseHelper } from '../../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../../helpers/entity-factory';
import { testDataSource } from '../../setup';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

describe('JwtStrategy Integration Tests', () => {
  let module: TestingModule;
  let jwtStrategy: JwtStrategy;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let entityManager: any;
  let jwtService: JwtService;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env.test' }),
        TypeOrmModule.forRootAsync({
          useFactory: () => ({
            type: 'postgres',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432', 10),
            username: process.env.DB_USERNAME || 'postgres',
            password: !process.env.DB_PASSWORD || process.env.DB_PASSWORD === '' ? undefined : process.env.DB_PASSWORD,
            database: process.env.DB_DATABASE || 'bytebattle_test',
            entities: ['src/**/*.entity.ts'],
            synchronize: true,
            logging: false,
          }),
        }),
        TypeOrmModule.forFeature([User]),
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: '7d' },
        }),
      ],
      providers: [JwtStrategy],
    }).compile();

    jwtStrategy = module.get<JwtStrategy>(JwtStrategy);
    jwtService = module.get<JwtService>(JwtService);
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await databaseHelper.cleanDatabase();
    await module.close();
  });

  describe('validate()', () => {
    it('should return user when user exists in database', async () => {
      const user = await entityFactory.createUser();
      const payload = {
        sub: user.id,
        email: user.email,
        role: user.role,
      };

      const result = await jwtStrategy.validate(payload);

      expect(result).toBeDefined();
      expect(result.id).toBe(user.id);
      expect(result.email).toBe(user.email);
    });

    it('should throw UnauthorizedException when user does not exist', async () => {
      const payload = {
        sub: '00000000-0000-0000-0000-000000000000',
        email: 'nonexistent@example.com',
        role: UserRole.STUDENT,
      };

      await expect(jwtStrategy.validate(payload)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should use role from token payload when provided (role override)', async () => {
      const user = await entityFactory.createUser({ role: UserRole.STUDENT });
      const payload = {
        sub: user.id,
        email: user.email,
        role: UserRole.ADMIN, // Override role
      };

      const result = await jwtStrategy.validate(payload);

      expect(result.role).toBe(UserRole.ADMIN); // Should use token role
    });

    it('should use database role when not in token payload', async () => {
      const user = await entityFactory.createUser({ role: UserRole.TA });
      const payload = {
        sub: user.id,
        email: user.email,
        // No role in payload
      };

      const result = await jwtStrategy.validate(payload);

      expect(result.role).toBe(UserRole.TA); // Should use database role
    });
  });
});
