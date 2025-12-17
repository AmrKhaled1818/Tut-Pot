# Cypress E2E Testing Guide

## Overview

Cypress tests verify that:
1. ✅ Data created by the test script appears in the frontend
2. ✅ All analytics show **REAL data** from the database (not mock)
3. ✅ User flows work correctly for all roles
4. ✅ UI components render and function properly

## Quick Start

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Create Test Data

First, run the test script to create real data in your database:

```bash
# From project root
./test-api.ps1  # Windows PowerShell
# or
./test-api.sh   # Linux/Mac Bash
```

### 3. Start Services

**Terminal 1 - Backend:**
```bash
cd backend
npm run start:dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 4. Run Tests

**Interactive Mode (Recommended):**
```bash
cd frontend
npm run cypress:open
```

**Headless Mode:**
```bash
cd frontend
npm run cypress:run
```

## Test Coverage

### Authentication Tests
- ✅ Login for Admin, TA, Student
- ✅ Invalid credentials handling
- ✅ Sign up form toggle

### Admin Flow Tests
- ✅ View courses created by script
- ✅ View sheets in courses
- ✅ View sessions in courses
- ✅ View analytics with real data

### TA Flow Tests
- ✅ View dashboard with courses/sessions
- ✅ View and clone sheets (TA-to-TA cloning)
- ✅ View sheet details with questions
- ✅ View analytics with real submission data
- ✅ Create session form validation

### Student Flow Tests
- ✅ View active sessions
- ✅ View available courses
- ✅ View session details
- ✅ See sheets in sessions
- ✅ OTP requirement verification

### Analytics Real Data Tests ⭐
**Most Important** - Verifies analytics are NOT mock:
- ✅ Session analytics from database
- ✅ Question analytics with real data
- ✅ Participation data over time
- ✅ Top students with real scores
- ✅ Verifies data is not empty/mock

### Full Flow Tests
- ✅ Complete end-to-end workflows
- ✅ Cross-role data visibility

## What Makes These Tests Special

### 1. Real Data Verification
Unlike typical E2E tests, these verify that:
- Data created by the script **actually appears** in the UI
- Analytics show **real numbers** from the database
- No mock data is displayed

### 2. Database Integration
Tests verify the full stack:
```
Test Script → Backend API → Database → Frontend → Cypress Test
```

### 3. Analytics Validation
The `05-analytics-real-data.cy.ts` test specifically:
- Checks that analytics show actual numbers (not just 0)
- Verifies data comes from database submissions
- Ensures no "coming soon" or empty state messages
- Confirms charts render with real data

## Test Execution Order

1. **First**: Run `test-api.ps1` or `test-api.sh` to create data
2. **Then**: Run Cypress tests to verify data appears in frontend

## Expected Test Data

Tests expect these items (created by script):
- Course: "Test Course - Data Structures"
- Sheets: "Test Sheet - Arrays and Strings", "Public Sheet - Linked Lists"
- Questions: "Two Sum Problem", "Binary Search MCQ"
- Session: "Test Session - Arrays Practice"
- Submissions: At least one from student

## Custom Commands

### `cy.login(email, password)`
```typescript
cy.login('admin@example.com', '12345678');
```

### `cy.waitForApi(method, url)`
```typescript
cy.waitForApi('GET', '/courses');
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Tests fail - "Element not found" | Ensure frontend is running on port 3000 |
| Tests fail - "Network error" | Ensure backend is running on port 5656 |
| Tests show empty data | Run test script first to create data |
| Cypress can't find elements | Increase timeout or check conditional rendering |

## CI/CD Integration

```yaml
# Example GitHub Actions workflow
name: E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: |
          cd backend && npm install && npm run start:dev &
          cd frontend && npm install && npm run dev &
          # Wait for services
          sleep 10
          # Run test script to create data
          ./test-api.sh
          # Run Cypress tests
          cd frontend && npm run cypress:run
```

## Key Test: Analytics Real Data

The most important test is `05-analytics-real-data.cy.ts` which verifies:

1. ✅ Analytics show actual numbers from database
2. ✅ Data is not mock or empty
3. ✅ Charts render with real data
4. ✅ All analytics endpoints return real data

This test ensures your analytics implementation uses **real data**, not mock responses.

## Next Steps

1. Run the test script to create data
2. Open Cypress: `npm run cypress:open`
3. Run tests and verify they pass
4. Check that data appears in your frontend
5. Verify analytics show real numbers

## Notes

- Tests are designed to work with the exact data created by the test script
- Some selectors may need adjustment based on your UI implementation
- All tests verify both functionality AND real data display
- Tests use appropriate timeouts for async data loading
