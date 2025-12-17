# Cypress E2E Tests

This directory contains end-to-end tests that verify the frontend displays real data created by the test script.

## Prerequisites

1. **Backend must be running** on `http://localhost:5656`
2. **Frontend must be running** on `http://localhost:3000`
3. **Test data must exist** - Run the test script first:
   ```bash
   # From project root
   ./test-api.ps1  # Windows
   # or
   ./test-api.sh   # Linux/Mac
   ```

## Installation

Install Cypress and dependencies:

```bash
cd frontend
npm install
```

## Running Tests

### Interactive Mode (Recommended for Development)

```bash
npm run cypress:open
```

This opens the Cypress Test Runner where you can:
- See all test files
- Run tests individually
- Watch tests execute in real-time
- Debug test failures

### Headless Mode (CI/CD)

```bash
npm run cypress:run
```

Runs all tests in headless mode (no browser UI).

### Run Specific Test File

```bash
npx cypress run --spec "cypress/e2e/05-analytics-real-data.cy.ts"
```

## Test Files

### `01-authentication.cy.ts`
Tests login functionality for all roles:
- Admin login
- TA login
- Student login
- Invalid credentials handling
- Sign up toggle

### `02-admin-flow.cy.ts`
Verifies Admin can see real data:
- Courses created by script
- Sheets in courses
- Sessions in courses
- Analytics with real data

### `03-ta-flow.cy.ts`
Tests TA functionality:
- View courses and sessions
- View sheets (My Sheets / Public Sheets)
- Clone sheets from other TAs
- View sheet details with questions
- View analytics with real submission data
- Create sessions (form validation)

### `04-student-flow.cy.ts`
Tests Student experience:
- View active sessions
- View available courses
- View session details
- See sheets in sessions
- OTP requirement verification
- View submission progress

### `05-analytics-real-data.cy.ts`
**Critical test** - Verifies analytics show REAL data (not mock):
- Session analytics from database
- Question analytics with real data
- Participation data over time
- Top students with real scores
- Verifies data is not empty/mock

### `06-full-flow.cy.ts`
End-to-end workflow tests:
- Complete TA workflow
- Complete Student workflow
- Complete Admin workflow

## What These Tests Verify

✅ **Real Data Display**: Tests verify that data created by the script appears in the frontend

✅ **No Mock Data**: Analytics tests specifically check that data comes from the database, not mock responses

✅ **User Flows**: Tests verify complete user journeys for each role

✅ **UI Functionality**: Tests verify buttons, navigation, and forms work correctly

✅ **Data Persistence**: Tests verify data persists and is accessible across page refreshes

## Test Data Requirements

The tests expect the following data to exist (created by `test-api.sh` or `test-api.ps1`):

- **Course**: "Test Course - Data Structures" (CS301)
- **Sheets**: 
  - "Test Sheet - Arrays and Strings"
  - "Public Sheet - Linked Lists"
- **Questions**:
  - "Two Sum Problem" (Programming)
  - "What is the time complexity of binary search?" (MCQ)
- **Session**: "Test Session - Arrays Practice"
- **Submissions**: At least one submission from student

## Custom Commands

### `cy.login(email, password)`
Logs in a user and waits for redirect:
```typescript
cy.login('admin@example.com', '12345678');
```

### `cy.waitForApi(method, url)`
Waits for an API call to complete:
```typescript
cy.waitForApi('GET', '/courses');
```

## Troubleshooting

### Tests fail with "Element not found"
- Ensure frontend is running: `npm run dev`
- Ensure backend is running on port 5656
- Run the test script first to create data

### Tests fail with "Network error"
- Check backend is accessible at `http://localhost:5656`
- Check CORS settings in backend
- Verify API endpoints are working

### Tests show empty data
- Run the test script to create test data
- Check database connection
- Verify users exist with correct credentials

### Cypress can't find elements
- Increase timeout: `cy.get('selector', { timeout: 10000 })`
- Check if element is conditionally rendered
- Verify page has loaded completely

## CI/CD Integration

To run tests in CI/CD:

```yaml
# Example GitHub Actions
- name: Run E2E Tests
  run: |
    npm run build
    npm run start &
    npm run cypress:run
```

## Best Practices

1. **Run test script first**: Always run `test-api.ps1` or `test-api.sh` before running Cypress tests
2. **Clean state**: Tests use `cy.clearLocalStorage()` to ensure clean state
3. **Wait for data**: Tests use appropriate timeouts to wait for async data loading
4. **Verify real data**: Analytics tests specifically verify data is not mock/empty

## Notes

- Tests are designed to work with data created by the test script
- Some tests may need adjustment based on UI implementation
- Tests verify both functionality AND that real data is displayed
- All tests verify data comes from backend, not frontend mocks
