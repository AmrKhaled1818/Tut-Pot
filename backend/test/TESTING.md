# Testing Guide

Quick guide to run tests for TutPot Backend.

## Prerequisites

- Node.js installed
- Docker installed (for test database)

## Setup Test Environment

### 1. Start Test Database

```bash
npm run test:db:start
```

This starts a PostgreSQL container on port 5433 for testing.

### 2. Verify Setup

```bash
npm run test:verify
```

This checks:
- `.env.test` configuration
- Database connection
- Test files availability

## Running Tests

### Unit Tests

```bash
npm run test:unit
```

Tests individual services in isolation.

### Integration Tests

```bash
# Run all integration tests
npm run test:integration

# Run specific category
npm run test:integration:auth
npm run test:integration:courses
npm run test:integration:questions
npm run test:integration:sheets
npm run test:integration:sessions
npm run test:integration:submissions
npm run test:integration:analytics
npm run test:integration:workflows

# Run specific file
npm run test:integration -- test/integration/questions/questions.integration.spec.ts
```

### E2E Tests

E2E (End-to-End) tests validate the complete HTTP request-response cycle by making actual API calls to the NestJS application. Unlike integration tests that test services in isolation, E2E tests verify the entire stack including:
- HTTP routing and middleware
- Authentication guards and authorization
- Request validation pipes
- Controller endpoints
- Service layer
- Database operations
- Response formatting

```bash
# Run all E2E tests
npm run test:e2e

# Run specific module E2E tests
npm run test:e2e:auth
npm run test:e2e:courses
npm run test:e2e:sheets
npm run test:e2e:questions
npm run test:e2e:sessions
npm run test:e2e:submissions
npm run test:e2e:analytics

# Run workflow tests (complete user journeys)
npm run test:e2e:workflows    # All workflow tests
npm run test:e2e:student      # Student journey: register → browse sessions → submit answers → view results
npm run test:e2e:ta           # TA workflow: create sheets → add questions → create sessions → view analytics
npm run test:e2e:admin        # Admin workflow: create courses → manage platform → access all resources

# Watch mode
npm run test:e2e:watch

# Coverage
npm run test:e2e:coverage
```

#### E2E Test Categories

**Module Tests** (`auth.e2e-spec.ts`, `courses.e2e-spec.ts`, etc.):
- Test individual API endpoints with various scenarios
- Verify HTTP status codes, request validation, and error handling
- Test role-based access control (Admin, TA, Student permissions)
- Validate request/response DTOs

**Workflow Tests** (in `workflows/` directory):
- **Student Journey** (`student-journey.e2e-spec.ts`): Tests the complete student experience:
  - User registration and login
  - Browsing available courses and sessions
  - Viewing questions in active sessions
  - Submitting answers (both MCQ and coding questions)
  - Viewing submission results and personal progress
  - Access restrictions (students cannot create content)

- **TA Workflow** (`ta-workflow.e2e-spec.ts`): Tests the Teaching Assistant workflow:
  - Creating problem sheets in courses
  - Adding questions (coding and MCQ) with test cases
  - Creating and configuring sessions (time limits, max attempts, etc.)
  - Publishing sessions for students
  - Viewing student submissions and analytics
  - Access restrictions (TAs cannot create/delete courses)

- **Admin Workflow** (`admin-workflow.e2e-spec.ts`): Tests the Administrator workflow:
  - Creating and managing courses
  - Full platform access (can view all content across courses)
  - Accessing analytics for any session
  - Deleting courses (with cascade behavior)
  - Platform-wide management capabilities

These workflow tests simulate real user scenarios from start to finish, ensuring the entire system works correctly for each user role.

### Watch Mode

```bash
npm run test:integration:watch
```

Auto-reruns tests when files change.

### Coverage Reports

```bash
npm run test:integration:coverage
```

Generates code coverage report.

## Stopping Test Database

```bash
npm run test:db:stop
```

## Troubleshooting

### Database Not Ready

If tests fail with database errors:

```bash
# Check database status
npm run test:db:check

# Restart database
npm run test:db:stop
npm run test:db:start
npm run test:verify
```

### Port Already in Use

If port 5433 is already in use, update `DB_PORT` in `.env.test` and restart:

```bash
npm run test:db:stop
# Edit .env.test to change DB_PORT
npm run test:db:start
```

## Test Structure

```
test/
├── integration/          # Integration tests (service-level)
│   ├── auth/            # Authentication tests
│   ├── courses/         # Course tests
│   ├── questions/       # Question tests
│   ├── sheets/          # Sheet tests
│   ├── sessions/        # Session tests
│   ├── submissions/     # Submission tests
│   ├── analytics/       # Analytics tests
│   ├── workflows/       # Workflow tests
│   └── helpers/         # Test utilities
├── unit/                # Unit tests
└── e2e/                 # E2E tests (HTTP endpoint-level)
    ├── helpers/         # E2E test helpers
    │   ├── http-request.helper.ts
    │   ├── e2e-auth.helper.ts
    │   ├── e2e-data.helper.ts
    │   └── index.ts
    ├── workflows/       # Complete user journey tests
    │   ├── student-journey.e2e-spec.ts
    │   ├── ta-workflow.e2e-spec.ts
    │   └── admin-workflow.e2e-spec.ts
    ├── e2e-setup.ts     # Global E2E setup
    ├── app.e2e-spec.ts
    ├── auth.e2e-spec.ts
    ├── courses.e2e-spec.ts
    ├── sheets.e2e-spec.ts
    ├── questions.e2e-spec.ts
    ├── sessions.e2e-spec.ts
    ├── submissions.e2e-spec.ts
    └── analytics.e2e-spec.ts
```

## Quick Reference

| Command | Description |
|---------|-------------|
| `npm run test:db:start` | Start test database |
| `npm run test:db:stop` | Stop test database |
| `npm run test:db:check` | Check database status |
| `npm run test:verify` | Verify test setup |
| `npm run test:unit` | Run unit tests |
| `npm run test:integration` | Run all integration tests |
| `npm run test:e2e` | Run all E2E tests |
| `npm run test:e2e:auth` | Run auth E2E tests |
| `npm run test:e2e:courses` | Run courses E2E tests |
| `npm run test:e2e:workflows` | Run workflow E2E tests |
| `npm run test:e2e:watch` | E2E watch mode |
| `npm run test:e2e:coverage` | E2E coverage report |
| `npm run test:integration:watch` | Integration watch mode |
| `npm run test:integration:coverage` | Integration coverage report |
