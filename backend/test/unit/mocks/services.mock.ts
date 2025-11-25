/**
 * TutPot Backend Unit Tests - Service Mocks
 * 
 * This file contains mock factories for all services used in the application.
 */

/**
 * Mock JwtService
 */
export function createMockJwtService() {
  return {
    sign: jest.fn().mockReturnValue('mock-jwt-token'),
    signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
    verify: jest.fn().mockReturnValue({ sub: 'user-id', email: 'test@test.com', role: 'STUDENT' }),
    verifyAsync: jest.fn().mockResolvedValue({ sub: 'user-id', email: 'test@test.com', role: 'STUDENT' }),
    decode: jest.fn().mockReturnValue({ sub: 'user-id', email: 'test@test.com', role: 'STUDENT' }),
  };
}

/**
 * Mock GraderService
 */
export function createMockGraderService() {
  return {
    grade: jest.fn().mockResolvedValue({
      status: 'PASSED',
      score: 100,
      maxScore: 100,
      executionTime: 0.05,
      memoryUsed: 256,
      testResults: [],
    }),
  };
}

/**
 * Mock MCQGraderService
 */
export function createMockMCQGraderService() {
  return {
    grade: jest.fn().mockReturnValue({
      passed: true,
      score: 1,
      maxScore: 1,
    }),
  };
}

/**
 * Mock MockCodeRunnerService
 */
export function createMockCodeRunnerService() {
  return {
    executeCode: jest.fn().mockResolvedValue({
      passed: true,
      actualOutput: 'expected output',
      executionTime: 0.05,
      memoryUsed: 256,
      error: undefined,
    }),
  };
}

/**
 * Mock ConfigService
 */
export function createMockConfigService() {
  return {
    get: jest.fn((key: string, defaultValue?: any) => {
      const config: Record<string, any> = {
        JWT_SECRET: 'test-secret',
        JWT_EXPIRES_IN: '7d',
        DB_HOST: 'localhost',
        DB_PORT: 5432,
        DB_DATABASE: 'test_db',
        NODE_ENV: 'test',
      };
      return config[key] ?? defaultValue;
    }),
  };
}

/**
 * Mock Reflector (for guards)
 */
export function createMockReflector() {
  return {
    get: jest.fn(),
    getAll: jest.fn(),
    getAllAndMerge: jest.fn(),
    getAllAndOverride: jest.fn(),
  };
}

/**
 * Mock ExecutionContext (for guards and decorators)
 */
export function createMockExecutionContext(overrides: {
  user?: any;
  requiredRoles?: string[];
  handler?: any;
  class?: any;
} = {}) {
  const mockRequest = {
    user: overrides.user || { id: 'user-id', email: 'test@test.com', role: 'STUDENT' },
    headers: {
      authorization: 'Bearer mock-jwt-token',
    },
  };

  return {
    switchToHttp: jest.fn().mockReturnValue({
      getRequest: jest.fn().mockReturnValue(mockRequest),
      getResponse: jest.fn().mockReturnValue({}),
    }),
    getHandler: jest.fn().mockReturnValue(overrides.handler || {}),
    getClass: jest.fn().mockReturnValue(overrides.class || {}),
    getType: jest.fn().mockReturnValue('http'),
    getArgs: jest.fn().mockReturnValue([mockRequest, {}, {}]),
    getArgByIndex: jest.fn().mockReturnValue(mockRequest),
  };
}

/**
 * Mock bcrypt functions
 */
export const mockBcrypt = {
  hash: jest.fn().mockResolvedValue('hashed-password'),
  compare: jest.fn().mockResolvedValue(true),
  genSalt: jest.fn().mockResolvedValue('salt'),
};
