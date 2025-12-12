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

```bash
npm run test:e2e
```

Full end-to-end application tests.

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
├── integration/          # Integration tests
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
└── e2e/                 # E2E tests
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
| `npm run test:e2e` | Run E2E tests |
| `npm run test:integration:watch` | Watch mode |
| `npm run test:integration:coverage` | Coverage report |
