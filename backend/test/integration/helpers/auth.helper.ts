import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../../../src/auth/entities/user.entity';
import { EntityManager } from 'typeorm';

/**
 * Auth helper for integration tests
 * Creates users and generates JWT tokens using actual implementations
 */
export class AuthHelper {
  constructor(
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  /**
   * Create a user with actual password hashing
   */
  async createUser(overrides: Partial<User> = {}): Promise<User> {
    const defaultUser = {
      email: `test-${Date.now()}@example.com`,
      name: 'Test User',
      passwordHash: await bcrypt.hash('password123', 10),
      role: UserRole.STUDENT,
      ...overrides,
    };

    const user = this.userRepository.create(defaultUser);
    return this.userRepository.save(user);
  }

  /**
   * Create an admin user
   */
  async createAdminUser(overrides: Partial<User> = {}): Promise<User> {
    return this.createUser({ role: UserRole.ADMIN, ...overrides });
  }

  /**
   * Create a TA user
   */
  async createTAUser(overrides: Partial<User> = {}): Promise<User> {
    return this.createUser({ role: UserRole.TA, ...overrides });
  }

  /**
   * Create a student user
   */
  async createStudentUser(overrides: Partial<User> = {}): Promise<User> {
    return this.createUser({ role: UserRole.STUDENT, ...overrides });
  }

  /**
   * Generate JWT token for a user (using actual JWT service)
   */
  generateToken(user: User): string {
    const payload = { sub: user.id, email: user.email, role: user.role };
    return this.jwtService.sign(payload);
  }

  /**
   * Create user and generate token
   */
  async createUserWithToken(
    overrides: Partial<User> = {},
  ): Promise<{ user: User; token: string }> {
    const user = await this.createUser(overrides);
    const token = this.generateToken(user);
    return { user, token };
  }

  /**
   * Verify password hash using actual bcrypt
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}

/**
 * Create AuthHelper instance
 */
export function createAuthHelper(
  entityManager: EntityManager,
  jwtService: JwtService,
): AuthHelper {
  const userRepository = entityManager.getRepository(User);
  return new AuthHelper(userRepository, jwtService);
}
