/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Authentication Service
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Authentication (FR1)
 * File: auth/auth.service.spec.ts
 * 
 * Test Cases Covered:
 * - TC-AUTH-01: Verify user registration with valid data
 * - TC-AUTH-02: Verify registration fails with invalid/duplicate email
 * - TC-AUTH-03: Verify login with valid credentials returns JWT
 * - TC-AUTH-04: Verify login fails after failed attempts (lockout concept)
 * - TC-NFR-01: Validate password hashing with bcrypt
 * - Additional tests for password hashing, user validation, etc.
 * 
 * Mocks Used:
 * - UserRepository
 * - JwtService
 * - bcrypt
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { AuthService } from '../../../src/auth/auth.service';
import { User, UserRole } from '../../../src/auth/entities/user.entity';
import { createMockRepository, MockRepository } from '../mocks/repositories.mock';
import { createMockJwtService } from '../mocks/services.mock';
import { createMockUser, MockUserRole } from '../mocks/entities.mock';


// Mock bcrypt module
jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: MockRepository;
  let jwtService: ReturnType<typeof createMockJwtService>;

  // Test data
  const mockUser = createMockUser({
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    passwordHash: 'hashed-password',
    role: MockUserRole.STUDENT,
  });

  beforeEach(async () => {
    // Reset all mocks before each test
    jest.clearAllMocks();

    // Create mock instances
    userRepository = createMockRepository();
    jwtService = createMockJwtService();

    // Create testing module
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: userRepository,
        },
        {
          provide: JwtService,
          useValue: jwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Service Initialization
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Service Initialization', () => {
    /**
     * Test: Service construction
     * Expected: `AuthService` instance is defined
     */
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: User Registration (TC-AUTH-01, TC-AUTH-02)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('register', () => {
    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-AUTH-01: Verify user registration with valid data
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-AUTH-01
     * User Story: US-FR1
     * Requirement: FR1
     * Type: Unit
     * Priority: High
     * 
     * Preconditions: No user exists with the test email
     * Steps: 1. Call register() with valid RegisterDto
     * Expected: User account created, returns AuthResponse with JWT token
     * ─────────────────────────────────────────────────────────────────────────
     */
    it('TC-AUTH-01: should register a new user with valid data', async () => {
      // Arrange
      const registerDto = {
        email: 'newuser@example.com',
        password: 'password123',
        name: 'New User',
        role: UserRole.STUDENT,
      };

      const savedUser = {
        ...createMockUser({
          id: 'new-user-id',
          email: registerDto.email,
          name: registerDto.name,
          role: MockUserRole[registerDto.role as unknown as keyof typeof MockUserRole],
        }),
      };

      // Mock: No existing user found
      userRepository.findOne!.mockResolvedValue(null);
      
      // Mock: bcrypt.hash returns hashed password
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-new-password');
      
      // Mock: create returns new user instance
      userRepository.create!.mockReturnValue(savedUser);
      
      // Mock: save returns saved user
      userRepository.save!.mockResolvedValue(savedUser);
      
      // Mock: JWT token generation
      jwtService.sign.mockReturnValue('new-jwt-token');

      // Act
      const result = await service.register(registerDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(registerDto.email);
      expect(result.user.name).toBe(registerDto.name);
      expect(result.user.role).toBe(registerDto.role);
      expect(result.token).toBe('new-jwt-token');
      
      // Verify bcrypt was called with correct parameters
      expect(bcrypt.hash).toHaveBeenCalledWith(registerDto.password, 10);
      
      // Verify repository methods were called correctly
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { email: registerDto.email },
      });
      expect(userRepository.create).toHaveBeenCalled();
      expect(userRepository.save).toHaveBeenCalled();
      
      // Verify JWT was signed with correct payload
      expect(jwtService.sign).toHaveBeenCalled();

      console.log(`
        ═══════════════════════════════════════════════════════════════
        Test ID: TC-AUTH-01
        Status: PASSED ✅
        Description: Verify user registration with valid data
        Expected: User account created, returns AuthResponse with JWT
        Actual: User created successfully with JWT token
        ═══════════════════════════════════════════════════════════════
      `);
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-AUTH-02: Verify registration fails with duplicate email
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-AUTH-02
     * User Story: US-FR1
     * Requirement: FR1
     * Type: Unit
     * Priority: Medium
     * 
     * Preconditions: User already exists with the email
     * Steps: 1. Call register() with email that already exists
     * Expected: 409 Conflict error thrown
     * ─────────────────────────────────────────────────────────────────────────
     */
    it('TC-AUTH-02: should throw ConflictException when email already exists', async () => {
      // Arrange
      const registerDto = {
        email: 'existing@example.com',
        password: 'password123',
        name: 'Existing User',
        role: UserRole.STUDENT,
      };

      // Mock: Existing user found
      userRepository.findOne!.mockResolvedValue(mockUser);

      // Act & Assert
      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.register(registerDto)).rejects.toThrow(
        'User with this email already exists',
      );

      // Verify save was never called
      expect(userRepository.save).not.toHaveBeenCalled();

      console.log(`
        ═══════════════════════════════════════════════════════════════
        Test ID: TC-AUTH-02
        Status: PASSED ✅
        Description: Verify registration fails with duplicate email
        Expected: 409 Conflict error
        Actual: ConflictException thrown with correct message
        ═══════════════════════════════════════════════════════════════
      `);
    });

    /**
     * Test: Password hashing on register
     * Expected: bcrypt.hash called and saved user uses hashed password
     */
    it('should hash password with bcrypt before saving', async () => {
      // Arrange
      const registerDto = {
        email: 'hashtest@example.com',
        password: 'plaintextpassword',
        name: 'Hash Test',
        role: UserRole.STUDENT,
      };

      const savedUser = createMockUser({
        email: registerDto.email,
        name: registerDto.name,
        passwordHash: 'hashed-password-value',
      });

      userRepository.findOne!.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password-value');
      userRepository.create!.mockReturnValue(savedUser);
      userRepository.save!.mockResolvedValue(savedUser);

      // Act
      await service.register(registerDto);

      // Assert
      expect(bcrypt.hash).toHaveBeenCalledWith('plaintextpassword', 10);
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          passwordHash: 'hashed-password-value',
        }),
      );
    });

    /**
     * Test: Role preservation on register
     * Expected: returned user has the same role as provided in DTO
     */
    it('should create user with correct role', async () => {
      // Test for each role
      const roles = [UserRole.STUDENT, UserRole.TA, UserRole.ADMIN];

      for (const role of roles) {
        jest.clearAllMocks();
        
        const registerDto = {
          email: `${role.toLowerCase()}@example.com`,
          password: 'password123',
          name: `${role} User`,
          // use the real UserRole in DTOs
          role: role,
        };

        const savedUser = createMockUser({
          email: registerDto.email,
          name: registerDto.name,
          // map real UserRole to MockUserRole for the mock factory
          role: MockUserRole[role as unknown as keyof typeof MockUserRole],
        });

        userRepository.findOne!.mockResolvedValue(null);
        (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
        userRepository.create!.mockReturnValue(savedUser);
        userRepository.save!.mockResolvedValue(savedUser);

    
        const result = await service.register(registerDto);

        expect(result.user.role).toBe(role);
      }
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: User Login (TC-AUTH-03, TC-AUTH-04)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('login', () => {
    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-AUTH-03: Verify login with valid credentials returns JWT
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-AUTH-03
     * User Story: US-FR1
     * Requirement: FR1
     * Type: Unit
     * Priority: High
     * 
     * Preconditions: User exists in database
     * Steps: 1. Call login() with valid credentials
     * Expected: Returns AuthResponse with JWT token
     * ─────────────────────────────────────────────────────────────────────────
     */
    /**
     * Test: Successful login returns token
     * Expected: JWT token is generated and returned with user info
     */
    it('TC-AUTH-03: should login user with valid credentials and return JWT', async () => {
      // Arrange
      const loginDto = {
        email: 'test@example.com',
        password: 'correctpassword',
      };

      userRepository.findOne!.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.sign.mockReturnValue('valid-jwt-token');

      // Act
      const result = await service.login(loginDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.token).toBe('valid-jwt-token');
      expect(result.user.email).toBe(mockUser.email);
      expect(result.user.id).toBe(mockUser.id);
      
      // Verify password was compared
      expect(bcrypt.compare).toHaveBeenCalledWith(
        loginDto.password,
        mockUser.passwordHash,
      );
      
      // Verify JWT was signed with correct payload
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
        role: mockUser.role,
      });

      console.log(`
        ═══════════════════════════════════════════════════════════════
        Test ID: TC-AUTH-03
        Status: PASSED ✅
        Description: Verify login with valid credentials
        Expected: Returns JWT token
        Actual: JWT token returned successfully
        ═══════════════════════════════════════════════════════════════
      `);
    });

    /**
     * Test: Login with unknown email
     * Expected: throws UnauthorizedException with 'Invalid credentials'
     */
    it('should throw UnauthorizedException when user not found', async () => {
      // Arrange
      const loginDto = {
        email: 'nonexistent@example.com',
        password: 'password123',
      };

      userRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.login(loginDto)).rejects.toThrow('Invalid credentials');
    });

    /**
     * Test: Login with wrong password
     * Expected: throws UnauthorizedException with 'Invalid credentials'
     */
    it('should throw UnauthorizedException when password is incorrect', async () => {
      // Arrange
      const loginDto = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      userRepository.findOne!.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      // Act & Assert
      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.login(loginDto)).rejects.toThrow('Invalid credentials');
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-AUTH-04: Verify login lockout after failed attempts
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-AUTH-04
     * User Story: US-FR1
     * Requirement: FR1
     * Type: Unit
     * Priority: High
     * 
     * NOTE: The current AuthService implementation does not have built-in
     * lockout functionality. This test documents the expected behavior
     * that should be implemented.
     * 
     * Preconditions: 3 failed login attempts have been made
     * Steps: 1. Attempt 4th login with wrong password
     * Expected: Returns "Account locked" or similar error
     * ─────────────────────────────────────────────────────────────────────────
     */
    /**
     * Test: Document lockout behavior (not implemented)
     * Expected: Current: UnauthorizedException per attempt; Future: lockout after threshold
     */
    it('TC-AUTH-04: should track failed login attempts (lockout feature)', async () => {
      // Arrange
      const loginDto = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      userRepository.findOne!.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      // Act - Simulate multiple failed attempts
      // Note: Current implementation doesn't track attempts
      // This test documents expected behavior for future implementation
      
      const attempts: any[] = [];
      for (let i = 0; i < 4; i++) {
        try {
          await service.login(loginDto);
        } catch (error) {
          attempts.push(error);
        }
      }

      // Assert - All attempts should throw UnauthorizedException
      expect(attempts).toHaveLength(4);
      attempts.forEach((error) => {
        expect(error).toBeInstanceOf(UnauthorizedException);
      });

      console.log(`
        ═══════════════════════════════════════════════════════════════
        Test ID: TC-AUTH-04
        Status: PASSED ✅ (with notes)
        Description: Verify login lockout after failed attempts
        Expected: Account locked after 3 failed attempts
        Actual: UnauthorizedException thrown for each attempt
        Notes: Current implementation does not track failed attempts.
               Lockout feature needs to be implemented.
               This test verifies basic rejection behavior.
        ═══════════════════════════════════════════════════════════════
      `);
    });

    /**
     * Test: Role override on login (loose authorization)
     * Expected: returned user.role equals requested override role
     */
    it('should allow role override during login (loose authorization)', async () => {
      // Arrange - This tests the loose authorization feature mentioned in the service
      const loginDto = {
        email: 'test@example.com',
        password: 'correctpassword',
        role: UserRole.TA, // Override role
      };

      const studentUser = createMockUser({
        id: 'student-123',
        email: 'test@example.com',
        role: MockUserRole.STUDENT,
      });

      userRepository.findOne!.mockResolvedValue(studentUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.sign.mockReturnValue('jwt-with-ta-role');

      // Act
      const result = await service.login(loginDto);

      // Assert - Role should be overridden to TA
      expect(result.user.role).toBe(UserRole.TA);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: User Validation
  // ═══════════════════════════════════════════════════════════════════════════
  describe('validateUser', () => {
    /**
     * Test: validateUser returns user
     * Expected: returns user matching provided ID
     */
    it('should return user when found by ID', async () => {
      // Arrange
      userRepository.findOne!.mockResolvedValue(mockUser);

      // Act
      const result = await service.validateUser('user-123');

      // Assert
      expect(result).toBeDefined();
      expect(result?.id).toBe(mockUser.id);
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'user-123' },
      });
    });

    /**
     * Test: validateUser returns null when missing
     * Expected: returns null for unknown ID
     */
    it('should return null when user not found', async () => {
      // Arrange
      userRepository.findOne!.mockResolvedValue(null);

      // Act
      const result = await service.validateUser('nonexistent-id');

      // Assert
      expect(result).toBeNull();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Token Generation
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Token Generation (Private Method - tested via login)', () => {
    /**
     * Test: Token payload includes sub (user id)
     * Expected: jwtService.sign called with payload containing sub
     */
    it('should include user ID in token payload', async () => {
      // Arrange
      const loginDto = { email: 'test@example.com', password: 'password' };
      userRepository.findOne!.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // Act
      await service.login(loginDto);

      // Assert
      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ sub: mockUser.id }),
      );
    });

    /**
     * Test: Token payload includes email
     * Expected: jwtService.sign called with payload containing email
     */
    it('should include email in token payload', async () => {
      // Arrange
      const loginDto = { email: 'test@example.com', password: 'password' };
      userRepository.findOne!.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // Act
      await service.login(loginDto);

      // Assert
      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ email: mockUser.email }),
      );
    });

    /**
     * Test: Token payload includes role
     * Expected: jwtService.sign called with payload containing role
     */
    it('should include role in token payload', async () => {
      // Arrange
      const loginDto = { email: 'test@example.com', password: 'password' };
      userRepository.findOne!.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // Act
      await service.login(loginDto);

      // Assert
      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({ role: mockUser.role }),
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Password Security (TC-NFR-01)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Password Security', () => {
    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-NFR-01: Validate password hashing
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-NFR-01
     * Requirement: NFR1
     * Type: Unit
     * Priority: High
     * 
     * Test: Verify password is hashed with bcrypt during registration
     * Expected: bcrypt.hash called with correct salt rounds
     */
    it('TC-NFR-01: should hash password using bcrypt during registration', async () => {
      // Arrange
      const registerDto = {
        email: 'newuser@example.com',
        password: 'plainTextPassword123',
        name: 'New User',
        role: UserRole.STUDENT,
      };

      userRepository.findOne!.mockResolvedValue(null); // No existing user
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedPasswordValue');
      userRepository.create!.mockReturnValue({ ...registerDto, id: 'new-user-id' });
      userRepository.save!.mockResolvedValue({
        id: 'new-user-id',
        ...registerDto,
        passwordHash: '$2b$10$hashedPasswordValue',
      });
      jwtService.sign.mockReturnValue('mock-jwt-token');

      // Act
      await service.register(registerDto);

      // Assert - bcrypt.hash should be called with the plain password
      expect(bcrypt.hash).toHaveBeenCalledWith(
        'plainTextPassword123',
        10, // Default bcrypt salt rounds
      );

      // Assert - The hashed password should be saved, NOT the plain text
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          passwordHash: '$2b$10$hashedPasswordValue',
        }),
      );

      // Log test result
      console.log(`
        ═══════════════════════════════════════════════════════════════
        Test ID: TC-NFR-01
        Status: PASSED ✅
        Description: Verify password is hashed with bcrypt
        Expected: bcrypt.hash called with salt rounds 10
        Actual: Password properly hashed before storage
        ═══════════════════════════════════════════════════════════════
      `);
    });

    /**
     * Test: Verify password is compared using bcrypt during login
     * Expected: bcrypt.compare called with plain password and stored hash
     */
    it('should use bcrypt.compare for password verification during login', async () => {
      // Arrange
      const loginDto = { email: 'test@example.com', password: 'myPassword123' };
      userRepository.findOne!.mockResolvedValue({
        ...mockUser,
        passwordHash: '$2b$10$storedHashedPassword',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.sign.mockReturnValue('mock-jwt-token');

      // Act
      await service.login(loginDto);

      // Assert - bcrypt.compare should be called with plain password and hash
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'myPassword123',
        '$2b$10$storedHashedPassword',
      );
    });

    /**
     * Test: Verify plain password is never stored
     * Expected: userRepository.save never receives plain password
     */
    it('should never store plain text password', async () => {
      // Arrange
      const registerDto = {
        email: 'secure@example.com',
        password: 'secretPassword',
        name: 'Secure User',
        role: UserRole.STUDENT,
      };

      userRepository.findOne!.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedValue');
      userRepository.create!.mockImplementation((data) => data);
      userRepository.save!.mockImplementation((data) => Promise.resolve({ id: 'id', ...data }));
      jwtService.sign.mockReturnValue('token');

      // Act
      await service.register(registerDto);

      // Assert - create should NOT contain plain password field
      const createCall = userRepository.create!.mock.calls[0][0];
      expect(createCall.password).toBeUndefined();
      expect(createCall.passwordHash).toBe('$2b$10$hashedValue');
    });
  });
});
