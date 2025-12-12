import request from 'supertest';
import { getHttpServer } from '../e2e-setup';
import { UserRole } from '../../../src/auth/entities/user.entity';

/**
 * Auth response interface
 */
export interface AuthResponse {
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
  };
  token: string;
}

/**
 * E2E Auth Helper for authentication operations via HTTP
 */
export class E2EAuthHelper {
  private users: Map<string, AuthResponse> = new Map();
  private counter = 0;

  /**
   * Generate a unique email
   */
  private generateUniqueEmail(prefix: string): string {
    this.counter++;
    return `${prefix}-${Date.now()}-${this.counter}@test.com`;
  }

  /**
   * Register a new user via the API
   */
  async register(
    email: string,
    password: string,
    name: string,
    role: UserRole,
  ): Promise<AuthResponse> {
    const response = await request(getHttpServer())
      .post('/auth/register')
      .send({ email, password, name, role });

    if (response.status !== 201) {
      throw new Error(
        `Registration failed: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    const authResponse: AuthResponse = response.body;
    this.users.set(email, authResponse);
    return authResponse;
  }

  /**
   * Login an existing user via the API
   */
  async login(email: string, password: string, role?: UserRole): Promise<AuthResponse> {
    const body: { email: string; password: string; role?: UserRole } = { email, password };
    if (role) {
      body.role = role;
    }

    const response = await request(getHttpServer())
      .post('/auth/login')
      .send(body);

    if (response.status !== 200) {
      throw new Error(
        `Login failed: ${response.status} - ${JSON.stringify(response.body)}`,
      );
    }

    return response.body;
  }

  /**
   * Create and register a student user
   */
  async createStudent(
    overrides: { email?: string; name?: string; password?: string } = {},
  ): Promise<AuthResponse> {
    const email = overrides.email || this.generateUniqueEmail('student');
    const name = overrides.name || 'Test Student';
    const password = overrides.password || 'password123';

    return this.register(email, password, name, UserRole.STUDENT);
  }

  /**
   * Create and register a TA user
   */
  async createTA(
    overrides: { email?: string; name?: string; password?: string } = {},
  ): Promise<AuthResponse> {
    const email = overrides.email || this.generateUniqueEmail('ta');
    const name = overrides.name || 'Test TA';
    const password = overrides.password || 'password123';

    return this.register(email, password, name, UserRole.TA);
  }

  /**
   * Create and register an admin user
   */
  async createAdmin(
    overrides: { email?: string; name?: string; password?: string } = {},
  ): Promise<AuthResponse> {
    const email = overrides.email || this.generateUniqueEmail('admin');
    const name = overrides.name || 'Test Admin';
    const password = overrides.password || 'password123';

    return this.register(email, password, name, UserRole.ADMIN);
  }

  /**
   * Get a cached user by email
   */
  getUser(email: string): AuthResponse | undefined {
    return this.users.get(email);
  }

  /**
   * Clear all cached users
   */
  clearCache(): void {
    this.users.clear();
  }
}

/**
 * Create a new E2EAuthHelper instance
 */
export function createE2EAuthHelper(): E2EAuthHelper {
  return new E2EAuthHelper();
}

