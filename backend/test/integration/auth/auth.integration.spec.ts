/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/ban-ts-comment */
/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Repository, EntityManager } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';

import { AuthService } from '../../../src/auth/auth.service';
import { AuthModule } from '../../../src/auth/auth.module';
import { User, UserRole } from '../../../src/auth/entities/user.entity';

import { DatabaseHelper } from '../helpers/database.helper';
import { AuthHelper, createAuthHelper } from '../helpers/auth.helper';
import { EntityFactory, createEntityFactory } from '../helpers/entity-factory';
import { testDataSource } from '../setup';

describe('AuthService Integration Tests', () => {
  let moduleRef: TestingModule;
  let authService: AuthService;
  let userRepository: Repository<User>;
  let jwtService: JwtService;

  let databaseHelper: DatabaseHelper;
  let entityManager: EntityManager;
  let authHelper: AuthHelper;
  let entityFactory: EntityFactory;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),

        TypeOrmModule.forRootAsync({
          useFactory: () => ({
            type: 'postgres',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5433', 10),
            username: process.env.DB_USERNAME || 'postgres',
            password: process.env.DB_PASSWORD || undefined,
            database: process.env.DB_DATABASE || 'bytebattle_test',
            entities: ['src/**/*.entity.ts'],
            synchronize: true,
            logging: false,
          }),
        }),

        TypeOrmModule.forFeature([User]),

        JwtModule.registerAsync({
          imports: [ConfigModule],
          useFactory: (configService: ConfigService) => ({
            secret: configService.get<string>('JWT_SECRET', 'test-secret'),
            signOptions: { expiresIn: '7d' },
          }),
          inject: [ConfigService],
        }),

        AuthModule,
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
    userRepository = moduleRef.get<Repository<User>>(getRepositoryToken(User));
    jwtService = moduleRef.get(JwtService);

    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;

    authHelper = createAuthHelper(entityManager, jwtService);
    entityFactory = createEntityFactory(entityManager);

  });

  beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await databaseHelper.cleanDatabase();
    await moduleRef.close();
  });

  /* ===================== REGISTER ===================== */

  describe('register()', () => {
    it('registers a user and hashes password', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        role: UserRole.STUDENT,
      };

      const result = await authService.register(dto);

      expect(result.user.email).toBe(dto.email);
      expect(result.user.role).toBe(dto.role);
      expect(result.token).toBeDefined();

      const user = await entityManager.findOne(User, {
        where: { email: dto.email },
      });

      expect(user).toBeDefined();
      expect(user!.passwordHash).not.toBe(dto.password);
      expect(await bcrypt.compare(dto.password, user!.passwordHash)).toBe(true);
    });

    it('throws ConflictException for duplicate email', async () => {
      const dto = {
        email: 'dup@example.com',
        password: 'password123',
        name: 'User',
        role: UserRole.STUDENT,
      };

      await authService.register(dto);

      await expect(authService.register(dto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  /* ===================== LOGIN ===================== */

  describe('login()', () => {
    const password = 'password123';
    let testUser: User;

    beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();

    // Create test data
      testUser = await entityFactory.createUser({
        email: 'login@example.com',
        passwordHash: await bcrypt.hash(password, 10),
      });
    });

    it('logs in and returns valid JWT', async () => {
      const result = await authService.login({
        email: testUser.email,
        password,
      });

      expect(result.user.id).toBe(testUser.id);
      expect(result.token).toBeDefined();

      const decoded = jwtService.decode(result.token) as Record<string, any>;
      expect(decoded.sub).toBe(testUser.id);
      expect(decoded.email).toBe(testUser.email);
    });

    it('throws UnauthorizedException for wrong email', async () => {
      await expect(
        authService.login({
          email: 'wrong@example.com',
          password,
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      await expect(
        authService.login({
          email: testUser.email,
          password: 'wrong',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('supports role override in token only', async () => {
      const result = await authService.login({
        email: testUser.email,
        password,
        role: UserRole.ADMIN,
      });

      const decoded = jwtService.decode(result.token) as Record<string, any>;
      expect(decoded.role).toBe(UserRole.ADMIN);

      const dbUser = await entityManager.findOne(User, {
        where: { id: testUser.id },
      });

      expect(dbUser!.role).toBe(testUser.role);
    });
  });

  /* ===================== VALIDATE USER ===================== */

  describe('validateUser()', () => {
    it('returns user when exists', async () => {
      const user = await entityFactory.createUser();

      const result = await authService.validateUser(user.id);

      expect(result).not.toBeNull();
      expect(result!.id).toBe(user.id);
    });

    it('returns null when user does not exist', async () => {
      const result = await authService.validateUser('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
  });

  /* ===================== JWT ===================== */

  describe('JWT generation', () => {
    it('creates valid token payload', async () => {
      const user = await entityFactory.createUser();

      const token = authHelper.generateToken(user);
      const decoded = jwtService.decode(token) as Record<string, any>;

      expect(decoded.sub).toBe(user.id);
      expect(decoded.email).toBe(user.email);
      expect(decoded.role).toBe(user.role);
    });
  });

  /* ===================== PASSWORD ===================== */

  describe('Password hashing', () => {
    it('verifies bcrypt hashes correctly', async () => {
      const password = 'secure123';
      const hash = await bcrypt.hash(password, 10);

      expect(await authHelper.verifyPassword(password, hash)).toBe(true);
      expect(await authHelper.verifyPassword('wrong', hash)).toBe(false);
    });
  });
});
