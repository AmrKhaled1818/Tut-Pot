# TutPot Backend Unit Tests

## Overview

This directory contains comprehensive unit tests for the TutPot (ByteBattle) backend application. The tests are organized by module and follow the Functional Requirements (FR1-FR6) specification.

## Test Structure

```
test/unit/
├── README.md                           # This documentation file
├── setup.ts                            # Global test setup and utilities
├── mocks/                              # Shared mock factories
│   ├── repositories.mock.ts            # Repository mock factories
│   ├── services.mock.ts                # Service mock factories
│   └── entities.mock.ts                # Entity mock factories
├── auth/                               # FR1: Authentication Module
│   ├── auth.service.spec.ts            # AuthService unit tests
│   └── guards.spec.ts                  # Auth guards tests
├── courses/                            # FR2: Courses + Roster Module
│   └── courses.service.spec.ts         # CoursesService unit tests
├── questions/                          # FR3: Question Bank
│   └── questions.service.spec.ts       # QuestionsService unit tests
├── sessions/                           # FR3: Session Builder
│   └── sessions.service.spec.ts        # SessionsService unit tests
├── sheets/                             # FR3: Sheets Module
│   └── sheets.service.spec.ts          # SheetsService unit tests
├── submissions/                        # FR4: Submissions Module
│   └── submissions.service.spec.ts     # SubmissionsService unit tests
├── grader/                             # FR4: Grader Module
│   ├── grader.service.spec.ts          # GraderService unit tests
│   └── mcq-grader.service.spec.ts      # MCQ grading tests
└── analytics/                          # FR5: Analytics Module
    └── analytics.service.spec.ts       # AnalyticsService unit tests
```

## Test Case Mapping

| Test ID | User Story | FR | Description | Type | Module | Priority | Status |
|---------|------------|----|-----------------------------|------|--------|----------|--------|
| TC-AUTH-01 | US-FR1 | FR1 | Verify user registration with valid data | Unit | Auth | High | Not Run |
| TC-AUTH-02 | US-FR1 | FR1 | Verify registration fails with invalid email | Unit | Auth | Med | Not Run |
| TC-AUTH-03 | US-FR1 | FR1 | Verify login with valid credentials | Unit | Auth | High | Not Run |
| TC-AUTH-04 | US-FR1 | FR1 | Verify login fails after 3 attempts (lockout) | Unit | Auth | High | Not Run |
| TC-AUTH-05 | US-FR1 | FR1 | Verify role-based guard denies unauthorized user | Unit | Auth | High | Not Run |

## Running Tests

### Run All Unit Tests
```bash
npm test -- --testPathPattern="test/unit"
```

### Run Tests in Watch Mode
```bash
npm run test:watch -- --testPathPattern="test/unit"
```

### Run Tests with Coverage
```bash
npm run test:cov -- --testPathPattern="test/unit"
```

### Run Specific Test File
```bash
npm test -- --testPathPattern="auth.service.spec.ts"
```

### Run Tests by Module
```bash
# Auth tests only
npm test -- --testPathPattern="test/unit/auth"

# Grader tests only
npm test -- --testPathPattern="test/unit/grader"

# Courses tests only
npm test -- --testPathPattern="test/unit/courses"
```

## Test Conventions

### Naming Conventions
- Test files: `*.spec.ts`
- Test suites: `describe('ServiceName', () => {})`
- Test cases: `it('should <expected behavior>', () => {})`
- Test case IDs: Documented in comments `// TC-AUTH-01`

### Test Structure (AAA Pattern)
```typescript
it('should do something', async () => {
  // Arrange - Set up test data and mocks
  const mockData = { ... };
  mockRepository.findOne.mockResolvedValue(mockData);

  // Act - Execute the function being tested
  const result = await service.someMethod(params);

  // Assert - Verify the expected outcome
  expect(result).toBeDefined();
  expect(mockRepository.findOne).toHaveBeenCalledWith({ ... });
});
```

## Module Test Details

### A. Authentication Module (FR1)
**File:** `auth/auth.service.spec.ts`

**Tests:**
| Test | Description | Mocks Used |
|------|-------------|------------|
| TC-AUTH-01 | User registration with valid data | UserRepository, JwtService, bcrypt |
| TC-AUTH-02 | Registration fails with duplicate email | UserRepository |
| TC-AUTH-03 | Login with valid credentials returns JWT | UserRepository, JwtService, bcrypt |
| TC-AUTH-04 | Login lockout after failed attempts | UserRepository |
| TC-AUTH-05 | Role-based guard denies unauthorized | Reflector |

### B. Courses Module (FR2)
**File:** `courses/courses.service.spec.ts`

**Tests:**
- Create course (admin only)
- Find all courses
- Find course by ID
- Delete course
- Role restrictions validation

### C. Question Bank + Session Builder (FR3)
**Files:** `questions/questions.service.spec.ts`, `sessions/sessions.service.spec.ts`, `sheets/sheets.service.spec.ts`

**Tests:**
- Question CRUD operations
- Test case management
- MCQ options management
- Session status calculation
- Sheet cloning

### D. Grader Module (FR4)
**Files:** `grader/grader.service.spec.ts`, `grader/mcq-grader.service.spec.ts`, `submissions/submissions.service.spec.ts`

**Tests:**
- Code grading with test cases
- MCQ grading
- Partial credit scoring
- Submission validation
- Attempt tracking

### E. Analytics Module (FR5)
**File:** `analytics/analytics.service.spec.ts`

**Tests:**
- Session analytics aggregation
- Participation rate calculation
- Accuracy percentage
- Completion rate

## Test Results Template

After running tests, document results:

```
═══════════════════════════════════════════════════════════════
TEST RESULTS - [Date]
═══════════════════════════════════════════════════════════════

Test ID: TC-AUTH-01
Status: PASSED ✅ / FAILED ❌
Execution Time: X ms
Description: Verify user registration with valid data
Preconditions: No user exists with the test email
Steps: 1. Call register() with valid RegisterDto
Expected: User account created, returns AuthResponse with JWT
Actual: [Fill after running]
Notes: [Any observations]

───────────────────────────────────────────────────────────────
```

## Coverage Requirements

| Module | Target Coverage | Current |
|--------|-----------------|---------|
| Auth | 80% | - |
| Courses | 75% | - |
| Questions | 75% | - |
| Sessions | 75% | - |
| Sheets | 75% | - |
| Grader | 90% | - |
| Submissions | 80% | - |
| Analytics | 75% | - |

## Dependencies

- Jest: ^30.2.0
- @nestjs/testing: ^11.1.9
- ts-jest: ^29.4.5

