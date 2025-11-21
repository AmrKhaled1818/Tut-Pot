# ByteBattle Backend

NestJS TypeScript backend for the ByteBattle CS practice platform.

## Architecture

This backend follows a **Layered Modular Monolith** architecture with clear separation of concerns:

- **Presentation Layer**: REST API Controllers
- **Application Layer**: Business logic services
- **Infrastructure Layer**: Database (PostgreSQL + TypeORM)

## Tech Stack

- **Framework**: NestJS (TypeScript)
- **ORM**: TypeORM
- **Database**: PostgreSQL
- **Auth**: Passport + JWT
- **Validation**: class-validator, class-transformer

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

3. Update the `.env` file with your database credentials:
```
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=alihossam
DB_PASSWORD=
DB_DATABASE=bytebattle
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d
PORT=5656
FRONTEND_URL=http://localhost:3000
```

Note: The default username will be your system username. If your PostgreSQL setup uses a different username or requires a password, update `DB_USERNAME` and `DB_PASSWORD` accordingly.

4. Make sure PostgreSQL is running and create the database:
```sql
CREATE DATABASE bytebattle;
```

5. Run the application:
```bash
npm run start:dev
```

The API will be available at `http://localhost:5656`

## API Endpoints

### Authentication
- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login

### Courses
- `GET /courses` - List all courses
- `GET /courses/:id` - Get course details
- `POST /courses` - Create course (TA/Admin only)

### Sessions
- `GET /sessions?courseId=xxx` - List sessions
- `GET /sessions/:id` - Get session with questions
- `POST /sessions` - Create session (TA only)
- `PATCH /sessions/:id` - Update session (TA only)
- `POST /sessions/:id/publish` - Publish session (TA only)

### Sheets
- `GET /sheets?courseId=xxx` - List sheets
- `GET /sheets/:id` - Get sheet with questions
- `POST /sheets` - Create sheet (TA only)
- `POST /sheets/:id/clone` - Clone a sheet (TA only)

### Questions
- `GET /questions?sheetId=xxx` - List questions
- `GET /questions/:id` - Get question (hides hidden test cases for students)
- `POST /questions` - Create question (TA only)
- `PATCH /questions/:id` - Update question (TA only)
- `DELETE /questions/:id` - Delete question (TA only)

### Submissions
- `POST /submissions` - Submit answer (coding/MCQ)
- `GET /submissions?sessionId=xxx&questionId=xxx` - Get submissions
- `GET /submissions/:id` - Get submission details

### Analytics
- `GET /analytics/sessions/:sessionId` - Session analytics (TA only)
- `GET /analytics/sessions/:sessionId/questions` - Question analytics (TA only)

## Project Structure

```
src/
├── auth/              # Authentication module
├── courses/           # Course management
├── sessions/          # Session management
├── sheets/            # Question sheets
├── questions/         # Question management
├── submissions/       # Submission & grading
├── analytics/         # Analytics module
├── common/            # Shared utilities (guards, decorators, filters)
└── config/            # Configuration files
```

## Features

- JWT-based authentication with role-based access control (ADMIN, TA, STUDENT)
- Course and session management
- Question bank with support for coding and MCQ questions
- Auto-grading system (mock implementation for beta)
- Analytics dashboard for TAs
- Sheet cloning functionality

## Development

- Run in development mode: `npm run start:dev`
- Build: `npm run build`
- Run tests: `npm run test`
- Lint: `npm run lint`

## Notes

- The auto-grader is currently a mock implementation for the beta version
- Database schema is auto-synchronized in development mode
- All endpoints require JWT authentication except `/auth/register` and `/auth/login`
