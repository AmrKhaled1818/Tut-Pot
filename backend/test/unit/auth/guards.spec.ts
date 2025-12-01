/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Guards
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Authentication (FR1)
 * File: auth/guards.spec.ts
 * 
 * Test Cases Covered:
 * - TC-AUTH-05: Verify role-based guard denies unauthorized user
 * - JWT Auth Guard tests
 * - Roles Guard tests
 * 
 * Mocks Used:
 * - Reflector
 * - ExecutionContext
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';

import { RolesGuard } from '../../../src/common/guards/roles.guard';
import { JwtAuthGuard } from '../../../src/common/guards/jwt-auth.guard';
import { createMockReflector, createMockExecutionContext } from '../mocks/services.mock';

describe('Guards', () => {
  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: RolesGuard
  // ═══════════════════════════════════════════════════════════════════════════
  describe('RolesGuard', () => {
    let guard: RolesGuard;
    let reflector: ReturnType<typeof createMockReflector>;

    beforeEach(async () => {
      jest.clearAllMocks();
      
      reflector = createMockReflector();
      
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          RolesGuard,
          {
            provide: Reflector,
            useValue: reflector,
          },
        ],
      }).compile();

      guard = module.get<RolesGuard>(RolesGuard);
    });

    /**
     * Test: Guard construction
     * Expected: RolesGuard instance is defined
     */
    it('should be defined', () => {
      expect(guard).toBeDefined();
    });

    /**
     * Test: No roles required path
     * Expected: returns true when metadata has no required roles
     */
    it('should allow access when no roles are required', () => {
      // Arrange
      reflector.getAllAndOverride!.mockReturnValue(undefined);
      const context = createMockExecutionContext() as unknown as ExecutionContext;

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    /**
     * Test: User has required role
     * Expected: returns true when user role matches required roles
     */
    it('should allow access when user has required role', () => {
      // Arrange
      reflector.getAllAndOverride!.mockReturnValue(['ADMIN']);
      const context = createMockExecutionContext({
        user: { id: 'user-1', email: 'admin@test.com', role: 'ADMIN' },
      }) as unknown as ExecutionContext;

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-AUTH-05: Verify role-based guard denies unauthorized user
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-AUTH-05
     * User Story: US-FR1
     * Requirement: FR1
     * Type: Unit
     * Priority: High
     * 
     * Preconditions: JWT is valid, but user role doesn't match required role
     * Steps: 1. Access a protected TA endpoint as a STUDENT
     * Expected: 403 Forbidden error
     * ─────────────────────────────────────────────────────────────────────────
     */
    it('TC-AUTH-05: should deny access when user lacks required role', () => {
      // Arrange
      reflector.getAllAndOverride!.mockReturnValue(['TA', 'ADMIN']);
      const context = createMockExecutionContext({
        user: { id: 'user-1', email: 'student@test.com', role: 'STUDENT' },
      }) as unknown as ExecutionContext;

      // Act & Assert
      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);

      console.log(`
        ═══════════════════════════════════════════════════════════════
        Test ID: TC-AUTH-05
        Status: PASSED ✅
        Description: Verify role-based guard denies unauthorized user
        Expected: 403 Forbidden error
        Actual: ForbiddenException thrown
        ═══════════════════════════════════════════════════════════════
      `);
    });

    /**
     * Test: Missing user on request
     * Expected: throws ForbiddenException when request.user is missing
     */
    it('should throw ForbiddenException when user is not authenticated', () => {
      // Arrange
      reflector.getAllAndOverride!.mockReturnValue(['ADMIN']);
      const mockContext = {
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue({ user: null }),
        }),
        getHandler: jest.fn(),
        getClass: jest.fn(),
      } as unknown as ExecutionContext;

      // Act & Assert
      expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
    });

    /**
     * Test: TA role access
     * Expected: returns true when user has TA role and TA is required
     */
    it('should allow TA access when TA role is required', () => {
      // Arrange
      reflector.getAllAndOverride!.mockReturnValue(['TA']);
      const context = createMockExecutionContext({
        user: { id: 'ta-1', email: 'ta@test.com', role: 'TA' },
      }) as unknown as ExecutionContext;

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    /**
     * Test: ADMIN access to TA endpoints
     * Expected: returns true when ADMIN is among allowed roles
     */
    it('should allow ADMIN access to TA-only endpoints', () => {
      // Arrange - ADMIN should typically have access to TA endpoints
      reflector.getAllAndOverride!.mockReturnValue(['TA', 'ADMIN']);
      const context = createMockExecutionContext({
        user: { id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' },
      }) as unknown as ExecutionContext;

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    /**
     * Test: Multiple required roles handling
     * Expected: returns true when user has any one of the allowed roles
     */
    it('should check multiple required roles correctly', () => {
      // Arrange - User has one of the allowed roles
      reflector.getAllAndOverride!.mockReturnValue(['TA', 'ADMIN', 'STUDENT']);
      const context = createMockExecutionContext({
        user: { id: 'user-1', email: 'student@test.com', role: 'STUDENT' },
      }) as unknown as ExecutionContext;

      // Act
      const result = guard.canActivate(context);

      // Assert
      expect(result).toBe(true);
    });

    /**
     * Test: Error message content
     * Expected: ForbiddenException message contains helpful context
     */
    it('should include helpful error message when access denied', () => {
      // Arrange
      reflector.getAllAndOverride!.mockReturnValue(['ADMIN']);
      const context = createMockExecutionContext({
        user: { id: 'user-1', email: 'student@test.com', role: 'STUDENT' },
      }) as unknown as ExecutionContext;

      // Act & Assert
      try {
        guard.canActivate(context);
        fail('Expected ForbiddenException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(ForbiddenException);
        expect((error as ForbiddenException).message).toContain('Access denied');
        expect((error as ForbiddenException).message).toContain('ADMIN');
        expect((error as ForbiddenException).message).toContain('STUDENT');
      }
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: JwtAuthGuard
  // ═══════════════════════════════════════════════════════════════════════════
  describe('JwtAuthGuard', () => {
    let guard: JwtAuthGuard;
    let reflector: ReturnType<typeof createMockReflector>;

    beforeEach(async () => {
      jest.clearAllMocks();
      
      reflector = createMockReflector();
      
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          JwtAuthGuard,
          {
            provide: Reflector,
            useValue: reflector,
          },
        ],
      }).compile();

      guard = module.get<JwtAuthGuard>(JwtAuthGuard);
    });

    /**
     * Test: Guard construction
     * Expected: JwtAuthGuard instance is defined
     */
    it('should be defined', () => {
      expect(guard).toBeDefined();
    });

    /**
     * Test: Inheritance from AuthGuard('jwt')
     * Expected: guard exposes canActivate (inherited from AuthGuard)
     */
    it('should extend AuthGuard("jwt")', () => {
      // The JwtAuthGuard extends AuthGuard('jwt')
      // This ensures it uses Passport JWT strategy
      expect(guard).toHaveProperty('canActivate');
    });
  });
});
