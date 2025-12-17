import request from 'supertest';
import { getHttpServer, cleanDatabase } from './e2e-setup';
import { UserRole } from '../../src/auth/entities/user.entity';

describe('Auth E2E Tests', () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  describe('POST /auth/register', () => {
    it('should register a new student user', async () => {
      const registerData = {
        email: 'newstudent@test.com',
        password: 'password123',
        name: 'New Student',
        role: UserRole.STUDENT,
      };

      const response = await request(getHttpServer())
        .post('/auth/register')
        .send(registerData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe(registerData.email);
      expect(response.body.user.name).toBe(registerData.name);
      expect(response.body.user.role).toBe(UserRole.STUDENT);
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('should register a new TA user', async () => {
      const registerData = {
        email: 'newta@test.com',
        password: 'password123',
        name: 'New TA',
        role: UserRole.TA,
      };

      const response = await request(getHttpServer())
        .post('/auth/register')
        .send(registerData);

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe(UserRole.TA);
    });

    it('should register a new admin user', async () => {
      const registerData = {
        email: 'newadmin@test.com',
        password: 'password123',
        name: 'New Admin',
        role: UserRole.ADMIN,
      };

      const response = await request(getHttpServer())
        .post('/auth/register')
        .send(registerData);

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe(UserRole.ADMIN);
    });

    it('should return 400 for duplicate email', async () => {
      const registerData = {
        email: 'duplicate@test.com',
        password: 'password123',
        name: 'First User',
        role: UserRole.STUDENT,
      };

      // Register first user
      await request(getHttpServer())
        .post('/auth/register')
        .send(registerData);

      // Try to register with same email
      const response = await request(getHttpServer())
        .post('/auth/register')
        .send({
          ...registerData,
          name: 'Second User',
        });

      expect(response.status).toBe(409);
    });

    it('should return 400 for invalid email format', async () => {
      const response = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'invalid-email',
          password: 'password123',
          name: 'Test User',
          role: UserRole.STUDENT,
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for password too short', async () => {
      const response = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@test.com',
          password: '12345', // Less than 6 characters
          name: 'Test User',
          role: UserRole.STUDENT,
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@test.com',
          // Missing password, name, and role
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for invalid role', async () => {
      const response = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@test.com',
          password: 'password123',
          name: 'Test User',
          role: 'INVALID_ROLE',
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for empty name', async () => {
      const response = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@test.com',
          password: 'password123',
          name: '',
          role: UserRole.STUDENT,
        });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    const testUser = {
      email: 'logintest@test.com',
      password: 'password123',
      name: 'Login Test User',
      role: UserRole.STUDENT,
    };

    beforeEach(async () => {
      // Register a user to login with
      await request(getHttpServer())
        .post('/auth/register')
        .send(testUser);
    });

    it('should login with valid credentials', async () => {
      const response = await request(getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('should return valid JWT token', async () => {
      const response = await request(getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        });

      expect(response.status).toBe(200);
      expect(response.body.token).toMatch(/^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/);
    });

    it('should return 401 for wrong password', async () => {
      const response = await request(getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: 'wrongpassword',
        });

      expect(response.status).toBe(401);
    });

    it('should return 401 for non-existent email', async () => {
      const response = await request(getHttpServer())
        .post('/auth/login')
        .send({
          email: 'nonexistent@test.com',
          password: 'password123',
        });

      expect(response.status).toBe(401);
    });

    it('should return 400 for missing email', async () => {
      const response = await request(getHttpServer())
        .post('/auth/login')
        .send({
          password: 'password123',
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing password', async () => {
      const response = await request(getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
        });

      expect(response.status).toBe(400);
    });

    it('should login with role override', async () => {
      const response = await request(getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
          role: UserRole.ADMIN, // Override role
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
    });
  });

  describe('Authentication Flow', () => {
    it('should complete register -> login flow', async () => {
      const userData = {
        email: 'flowtest@test.com',
        password: 'password123',
        name: 'Flow Test User',
        role: UserRole.STUDENT,
      };

      // Register
      const registerResponse = await request(getHttpServer())
        .post('/auth/register')
        .send(userData);

      expect(registerResponse.status).toBe(201);
      const userId = registerResponse.body.user.id;

      // Login
      const loginResponse = await request(getHttpServer())
        .post('/auth/login')
        .send({
          email: userData.email,
          password: userData.password,
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.user.id).toBe(userId);
    });

    it('should use token to access protected route', async () => {
      const userData = {
        email: 'protectedtest@test.com',
        password: 'password123',
        name: 'Protected Test User',
        role: UserRole.ADMIN,
      };

      // Register admin
      const registerResponse = await request(getHttpServer())
        .post('/auth/register')
        .send(userData);

      const token = registerResponse.body.token;

      // Access protected route (courses)
      const coursesResponse = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${token}`);

      expect(coursesResponse.status).toBe(200);
    });

    it('should reject access without token', async () => {
      const response = await request(getHttpServer())
        .get('/courses');

      expect(response.status).toBe(401);
    });

    it('should reject access with invalid token', async () => {
      const response = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
    });
  });
});

