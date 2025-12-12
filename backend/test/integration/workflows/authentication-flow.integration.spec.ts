/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { AuthService } from '../../../src/auth/auth.service';
import { AuthModule } from '../../../src/auth/auth.module';
import { User, UserRole } from '../../../src/auth/entities/user.entity';
import { AuthResponseDto } from '../../../src/auth/dto/auth-response.dto';
import { DatabaseHelper } from '../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../helpers/entity-factory';
import { AuthHelper, createAuthHelper } from '../helpers/auth.helper';
import { testDataSource } from '../setup';
import { JwtService } from '@nestjs/jwt';

describe('Authentication Workflow Integration Tests', () => {
  let module: TestingModule;
  let authService: AuthService;
  let userRepository: Repository<User>;
  let jwtService: JwtService;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let authHelper: AuthHelper;
  let entityManager: any;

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
            password:
              !process.env.DB_PASSWORD || process.env.DB_PASSWORD === ''
                ? undefined
                : process.env.DB_PASSWORD,
            database: process.env.DB_DATABASE || 'bytebattle_test',
            entities: ['src/**/*.entity.ts'],
            synchronize: true,
            logging: false,
          }),
        }),
        AuthModule,
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    jwtService = module.get<JwtService>(JwtService);
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
    authHelper = createAuthHelper(entityManager, jwtService);
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await databaseHelper.cleanDatabase();
    await module.close();
  });

  describe('Complete Authentication Flow', () => {
    it('should complete registration → login → token validation flow', async () => {
      // Step 1: Register user
      const registerResult = await authService.register({
        email: 'workflow@example.com',
        password: 'password123',
        name: 'Workflow User',
        role: UserRole.STUDENT,
      });

      expect(registerResult.user).toBeDefined();
      expect(registerResult.token).toBeDefined();

      // Step 2: Login with registered credentials
      const loginResult = await authService.login({
        email: 'workflow@example.com',
        password: 'password123',
      });

      expect(loginResult.user.id).toBe(registerResult.user.id);
      expect(loginResult.token).toBeDefined();

      // Step 3: Validate token
      const decoded = jwtService.decode(loginResult.token);
      expect(decoded.sub).toBe(registerResult.user.id);
      expect(decoded.email).toBe('workflow@example.com');

      // Step 4: Validate user exists in database
      const user = await authService.validateUser(registerResult.user.id);
      expect(user).not.toBeNull();
      if (user) {
        expect(user.email).toBe('workflow@example.com');
      }
    });

    it('should handle role override during login flow', async () => {
      // Register as student
      const registerResult = await authService.register({
        email: 'roleoverride@example.com',
        password: 'password123',
        name: 'Role Override User',
        role: UserRole.STUDENT,
      });

      // Login with role override
      const loginResult = await authService.login({
        email: 'roleoverride@example.com',
        password: 'password123',
        role: UserRole.ADMIN, // Override role
      });

      // Token should have overridden role
      const decoded = jwtService.decode(loginResult.token);
      expect(decoded.role).toBe(UserRole.ADMIN);

      // But database should still have original role
      const dbUser = await entityManager.findOne(User, {
        where: { id: registerResult.user.id },
      });
      expect(dbUser.role).toBe(UserRole.STUDENT);
    });

    it('should handle multiple users registering and logging in', async () => {
      const users: AuthResponseDto[] = [];
      for (let i = 0; i < 3; i++) {
        const result = await authService.register({
          email: `user${i}@example.com`,
          password: 'password123',
          name: `User ${i}`,
          role: UserRole.STUDENT,
        });
        users.push(result);
      }

      expect(users.length).toBe(3);

      // All users should be able to login
      for (const user of users) {
        const loginResult = await authService.login({
          email: user.user.email,
          password: 'password123',
        });
        expect(loginResult.user.id).toBe(user.user.id);
      }
    });

    it('should handle duplicate email registration error', async () => {
      await authService.register({
        email: 'duplicate@example.com',
        password: 'password123',
        name: 'User 1',
        role: UserRole.STUDENT,
      });

      await expect(
        authService.register({
          email: 'duplicate@example.com',
          password: 'password123',
          name: 'User 2',
          role: UserRole.STUDENT,
        }),
      ).rejects.toThrow();
    });

    it('should handle invalid credentials error', async () => {
      await authService.register({
        email: 'invalid@example.com',
        password: 'password123',
        name: 'Test User',
        role: UserRole.STUDENT,
      });

      await expect(
        authService.login({
          email: 'invalid@example.com',
          password: 'wrongpassword',
        }),
      ).rejects.toThrow();
    });
  });
});
