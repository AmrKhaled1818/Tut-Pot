# TutPot - Interactive CS Practice Platform

**ByteBattle** is a comprehensive full-stack web application designed to help Computer Science students practice coding problems, answer multiple-choice questions, and engage in interactive learning sessions with real-time feedback and gamification features.

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Backend Structure](#backend-structure)
5. [Frontend Structure](#frontend-structure)
6. [Database Schema](#database-schema)
7. [Key Features](#key-features)
8. [Setup & Installation](#setup--installation)
9. [API Endpoints](#api-endpoints)
10. [File Structure Breakdown](#file-structure-breakdown)

---

## 📌 Project Overview

**TutPot (ByteBattle)** is a multi-role educational platform with three user types:
- **Students**: Practice coding and answer questions in interactive sessions
- **Teaching Assistants (TAs)**: Create and manage courses, sessions, and problem sets
- **Admins**: Overall system administration and course management

The platform emphasizes:
- **Real-time Grading**: Automatic evaluation of coding submissions and MCQs
- **Gamification**: XP points, badges, streaks, and leaderboards
- **Analytics**: Comprehensive tracking of student performance and session metrics
- **Multi-Question Types**: Coding problems, multiple-choice questions, short-answer questions, and diagrams

---

## 🏗️ Architecture

The project follows a **Monorepo Structure** with completely separated frontend and backend:

```
TutPot/
├── backend/          # NestJS REST API
├── frontend/         # Next.js 16 React Application
└── .git/            # Version control
```

### Architecture Flow
```
Frontend (Next.js 16 + React 19)
        ↓ (HTTP/REST with Axios)
Backend (NestJS 11 + Express)
        ↓ (TypeORM ORM)
Database (PostgreSQL)
```

---

## 🛠️ Technology Stack

### Backend
| Layer | Technology | Version |
|-------|-----------|---------|
| **Runtime** | Node.js | Latest |
| **Framework** | NestJS | ^11.0.1 |
| **Database ORM** | TypeORM | ^0.3.28 |
| **Database** | PostgreSQL | 8.x |
| **Authentication** | JWT + Passport | ^4.0.1 |
| **Password Hashing** | bcrypt | ^6.0.0 |
| **Validation** | class-validator | ^0.14.2 |
| **Testing** | Jest | ^30.2.0 |
| **Linting** | ESLint | ^9.18.0 |

### Frontend
| Layer | Technology | Version |
|-------|-----------|---------|
| **Framework** | Next.js | ^16.0.3 |
| **React** | React 19 | ^19.2.0 |
| **HTTP Client** | Axios | ^1.13.2 |
| **Styling** | TailwindCSS | ^4 |
| **Animations** | Framer Motion | ^12.23.24 |
| **Charts** | Recharts | ^3.4.1 |
| **Code Editor** | Monaco Editor | ^4.7.0 |
| **Icons** | Lucide React + React Icons | Latest |
| **Utilities** | date-fns | ^4.1.0 |
| **Confetti** | canvas-confetti | ^1.9.4 |

---

## 🔌 Backend Structure

### Directory Organization

```
backend/
├── src/
│   ├── main.ts                 # Application entry point
│   ├── app.module.ts           # Root module with all imports
│   ├── auth/                   # Authentication module
│   ├── courses/                # Course management
│   ├── sheets/                 # Problem sheets
│   ├── sessions/               # Learning sessions
│   ├── questions/              # Question definitions
│   ├── submissions/            # Submission handling & grading
│   ├── analytics/              # Performance analytics
│   ├── common/                 # Guards, filters, decorators
│   └── config/                 # Database & JWT configs
├── test/                       # Test suites
├── package.json                # Dependencies
├── jest.config.ts              # Jest configuration
├── tsconfig.json               # TypeScript config
└── nest-cli.json               # NestJS CLI config
```

### Core Modules

#### 1. **Auth Module** (`src/auth/`)
Handles user authentication and authorization.

**Files:**
- `auth.service.ts` - User login, registration, JWT token generation
- `auth.controller.ts` - Auth endpoints
- `entities/user.entity.ts` - User database model
- `strategies/` - Passport JWT strategy
- `dto/` - Data transfer objects for auth requests

**Key Features:**
- User registration with email and password hashing (bcrypt)
- JWT-based authentication
- Role-based access control (ADMIN, TA, STUDENT)
- User enrollment in courses via many-to-many relationship

**Database Model:**
```
Users Table
├── id (UUID, Primary Key)
├── email (Unique)
├── name
├── passwordHash
├── role (ENUM: ADMIN, TA, STUDENT)
├── avatar (Optional)
└── timestamps
```

#### 2. **Courses Module** (`src/courses/`)
Manages course creation, enrollment, and course-related operations.

**Files:**
- `courses.service.ts` - Business logic for course management
- `courses.controller.ts` - Course REST endpoints
- `entities/course.entity.ts` - Course model
- `dto/` - Course DTOs

**Key Features:**
- Course creation by admins only
- Unique course codes
- Multiple TAs and students per course
- Course-sheet-session hierarchy

**Database Model:**
```
Courses Table
├── id (UUID, Primary Key)
├── name
├── code (Unique)
├── description
├── adminId (Foreign Key to User)
├── enrolledUsers (Many-to-Many)
├── sheets (One-to-Many)
├── sessions (One-to-Many)
└── timestamps
```

#### 3. **Sheets Module** (`src/sheets/`)
Manages problem sets (sheets) containing multiple questions.

**Files:**
- `sheets.service.ts` - Sheet operations (CRUD, clone)
- `sheets.controller.ts` - Sheet endpoints
- `entities/sheet.entity.ts` - Sheet model
- `dto/` - Sheet DTOs

**Key Features:**
- Create, read, update, delete sheets
- Clone sheets with all questions
- Public/private sheets
- Questions organized in sheets

**Database Model:**
```
Sheets Table
├── id (UUID, Primary Key)
├── title
├── description
├── courseId (Foreign Key)
├── isPublic
├── questions (One-to-Many)
└── timestamps
```

#### 4. **Questions Module** (`src/questions/`)
Defines different types of questions (Coding, MCQ, Short Answer, Diagram).

**Files:**
- `questions.service.ts` - Question CRUD operations
- `questions.controller.ts` - Question endpoints
- `entities/question.entity.ts` - Question model
- `entities/test-case.entity.ts` - Test case model for coding questions
- `entities/mcq-option.entity.ts` - MCQ option model
- `dto/` - Question DTOs

**Question Types:**
```typescript
enum QuestionType {
  CODING = 'CODING',           // Execute code against test cases
  MCQ = 'MCQ',                 // Multiple choice questions
  SHORT_ANSWER = 'SHORT_ANSWER',
  DIAGRAM = 'DIAGRAM'
}

enum Difficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD'
}

enum SupportedLanguage {
  PYTHON = 'python',
  CPP = 'cpp',
  JAVA = 'java'
}
```

**Database Models:**
```
Questions Table
├── id (UUID, Primary Key)
├── sheetId (Foreign Key)
├── type (ENUM)
├── title
├── description
├── difficulty
├── points
├── tags (Array)
├── language (Optional, for coding)
├── starterCode (Optional)
├── constraints (Optional)
├── examples (JSON Array)
├── testCases (One-to-Many)
├── mcqOptions (One-to-Many)
└── timestamps

Test Cases Table
├── id (UUID, Primary Key)
├── questionId (Foreign Key)
├── input
├── expectedOutput
├── isHidden (hidden from students)
└── points

MCQ Options Table
├── id (UUID, Primary Key)
├── questionId (Foreign Key)
├── text
└── isCorrect (boolean)
```

#### 5. **Sessions Module** (`src/sessions/`)
Manages learning sessions where students attempt questions.

**Files:**
- `sessions.service.ts` - Session operations
- `sessions.controller.ts` - Session endpoints
- `entities/session.entity.ts` - Session model
- `dto/` - Session DTOs

**Session Statuses:**
```typescript
enum SessionStatus {
  DRAFT = 'DRAFT',           // Not yet published
  UPCOMING = 'UPCOMING',     // Scheduled for future
  ACTIVE = 'ACTIVE',         // Currently open
  CLOSED = 'CLOSED'          // Ended
}
```

**Key Features:**
- Schedule sessions with open/close times
- Optional time limits per session
- Max attempts per question
- XP rewards for participation
- Optional passcode protection

**Database Model:**
```
Sessions Table
├── id (UUID, Primary Key)
├── title
├── description
├── courseId (Foreign Key)
├── status (ENUM)
├── opensAt (Timestamp)
├── closesAt (Timestamp)
├── timeLimitMinutes (Optional)
├── maxAttempts (Optional)
├── maxParticipants (Optional)
├── passcode (Optional)
├── xpReward
├── rules (Optional, text)
├── sheets (Many-to-Many)
├── submissions (One-to-Many)
└── timestamps
```

#### 6. **Submissions Module** (`src/submissions/`)
Handles student submissions and automatic grading.

**Files:**
- `submissions.service.ts` - Submission logic
- `submissions.controller.ts` - Submission endpoints
- `entities/submission.entity.ts` - Submission model
- `entities/test-result.entity.ts` - Individual test result
- `grader/grader.service.ts` - Main grading orchestrator
- `grader/mcq-grader.service.ts` - MCQ grading logic
- `grader/code-runner/mock-code-runner.service.ts` - Code execution mock

**Submission Status:**
```typescript
enum SubmissionStatus {
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  PENDING = 'PENDING'
}
```

**Grading Pipeline:**
1. Student submits code or selects MCQ option
2. GraderService determines question type
3. For coding: Execute code against test cases
4. For MCQ: Check if selected option is correct
5. Calculate score and store test results
6. Award XP if passed

**Database Models:**
```
Submissions Table
├── id (UUID, Primary Key)
├── questionId (Foreign Key)
├── sessionId (Foreign Key)
├── userId (Foreign Key)
├── code (Optional, for coding questions)
├── selectedOptionId (Optional, for MCQ)
├── answer (Optional, for short answer)
├── status (ENUM)
├── score
├── maxScore
├── executionTime
├── memoryUsed
├── language
├── attemptNumber
├── testResults (One-to-Many)
└── submittedAt (Timestamp)

Test Results Table
├── id (UUID, Primary Key)
├── submissionId (Foreign Key)
├── testCaseId (Foreign Key)
├── passed (boolean)
├── input
├── expectedOutput
├── actualOutput
├── executionTime
├── memoryUsed
└── error (if any)
```

#### 7. **Analytics Module** (`src/analytics/`)
Provides detailed performance metrics for sessions and questions.

**Files:**
- `analytics.service.ts` - Analytics calculations
- `analytics.controller.ts` - Analytics endpoints
- `dto/analytics-response.dto.ts` - Response DTOs

**Key Metrics:**
- Question-level analytics (attempts, accuracy, average score)
- Session-level analytics (participation, completion rate)
- Student performance tracking
- Question difficulty assessment

**Database Queries:**
Analyzes submissions data to calculate:
- Total attempts per question
- Success rate per question
- Average scores
- Student participation rates
- Time-based metrics

#### 8. **Common Module** (`src/common/`)
Reusable utilities shared across modules.

**Guards** (`common/guards/`):
- `jwt-auth.guard.ts` - Validates JWT tokens on protected routes
- `roles.guard.ts` - Enforces role-based access control

**Decorators** (`common/decorators/`):
- `current-user.decorator.ts` - Extracts current user from request
- `roles.decorator.ts` - Marks routes with required roles

**Filters** (`common/filters/`):
- `http-exception.filter.ts` - Global exception handler

#### 9. **Config Module** (`src/config/`)

**database.config.ts** - Database connection configuration:
- Connects to PostgreSQL
- Registers all entities
- Enables auto-synchronization in development
- Configures logging

**jwt.config.ts** - JWT configuration:
- Secret key management
- Token expiration settings
- Signing/verification strategies

### Database Configuration
```typescript
// Connection Details
Host: localhost (default)
Port: 5432 (default)
Database: bytebattle
Username/Password: From environment variables

// Auto-sync enabled in development
// Logging enabled in development
```

---

## 🎨 Frontend Structure

### Directory Organization

```
frontend/
├── app/                    # Next.js 16 app directory
│   ├── layout.tsx          # Root layout with AuthProvider
│   ├── page.tsx            # Home/redirect page
│   ├── login/              # Login page
│   ├── student-dashboard/  # Student dashboard
│   ├── ta-dashboard/       # TA dashboard
│   ├── courses/            # Course pages
│   ├── leaderboard/        # Global leaderboard
│   ├── profile/            # User profile
│   └── (student)/          # Student-only routes
├── components/
│   ├── layout/             # Layout components
│   ├── ui/                 # Reusable UI components
│   └── icons/              # Icon components
├── lib/
│   ├── api.ts              # Axios configuration
│   └── auth-context.tsx    # Auth context provider
├── services/               # API service layer
├── types/                  # TypeScript type definitions
└── public/                 # Static assets
```

### Key Frontend Features

#### Authentication Flow

**File:** `lib/auth-context.tsx`
- React Context for global auth state
- Provides `useAuth()` hook for all components
- Manages user state and login/logout
- Stores JWT token and user data in localStorage

**Protected Routes:**
- Components check `isAuthenticated` before rendering
- Redirects unauthenticated users to `/login`
- Routes check user role for access control

#### Services Layer

All API interactions go through service classes in `services/`:

1. **auth.service.ts**
   - Login/Register
   - Get current user
   - Check authentication status

2. **course.service.ts**
   - Get all courses
   - Get course by ID
   - Create courses
   - Calculate course statistics

3. **session.service.ts**
   - Get sessions by course
   - Get active sessions
   - Create/update sessions
   - Calculate progress

4. **submission.service.ts**
   - Submit answers (code or MCQ)
   - Get submissions by session
   - Handle grading results

5. **sheet.service.ts**
   - Get sheets by course
   - Create/update sheets
   - Get sheet questions

6. **question.service.ts**
   - Get questions by sheet
   - Create/update questions
   - Manage test cases and MCQ options

7. **analytics.service.ts**
   - Get session analytics
   - Get question analytics
   - Get participation data

8. **gamification.service.ts** (Placeholder)
   - User stats and XP tracking
   - Badge system
   - Leaderboard (currently returns empty - backend not implemented)

#### API Configuration

**File:** `lib/api.ts`
- Axios instance with base configuration
- Request interceptor: Attaches JWT token from localStorage
- Response interceptor: Handles 401 errors (redirects to login)
- Base URL from environment: `NEXT_PUBLIC_API_URL`

#### Page Components

1. **page.tsx** - Home page
   - Redirects authenticated users to dashboard
   - Redirects unauthenticated users to login

2. **login/page.tsx** - Login page
   - Email/password input
   - Role selection (for testing)
   - Registration link

3. **student-dashboard/page.tsx** - Student Dashboard
   - Active sessions display
   - XP and level information
   - Streaks and badges
   - Leaderboard (top 3)
   - Performance charts
   - Accuracy breakdown

4. **ta-dashboard/page.tsx** - TA Dashboard
   - Course management
   - Session creation/management
   - Student analytics
   - Question management

5. **courses/page.tsx** - Courses List
   - All courses available to user
   - Filter by role (student/ta)

6. **profile/page.tsx** - User Profile
   - User information
   - Statistics
   - Settings

7. **leaderboard/page.tsx** - Global Leaderboard
   - Top students by XP
   - Filter by period (week, month, all-time)

#### UI Components

**File:** `components/ui/`
- `GlassCard.tsx` - Glass-morphism card
- `Badge.tsx` - Status badges
- `XPBadge.tsx` - XP display component
- `PointsRing.tsx` - Circular progress ring
- `SessionCard.tsx` - Session preview card
- `SheetCard.tsx` - Sheet preview card
- `QuestionCard.tsx` - Question preview
- `LeaderboardPodium.tsx` - Top 3 winners display
- `NeonCard.tsx` - Neon-styled card
- `GradientButton.tsx` - Gradient styled button

#### Type Definitions

**File:** `types/`

Main types exported from `index.ts`:
- `user.types.ts` - User, UserRole, AuthResponse
- `course.types.ts` - Course, CourseWithStats
- `session.types.ts` - Session, SessionStatus, SessionWithProgress
- `sheet.types.ts` - Sheet, SheetWithQuestions
- `question.types.ts` - Question, QuestionType, Difficulty
- `submission.types.ts` - Submission, SubmissionStatus, GradingResult
- `analytics.types.ts` - Analytics data structures
- `gamification.types.ts` - XP, Badge, Leaderboard types

#### Styling & Design

**TailwindCSS 4:** Utility-first CSS framework
**Custom Fonts:**
- Inter: General UI text
- Poppins: Headings and CTAs
- Fira Code: Code display

**Design System:**
- Glass-morphism effects
- Neon/gradient accents
- Dark theme with purple/blue palette
- Smooth animations with Framer Motion

---

## 🗄️ Database Schema

### Relationships Overview

```
Users (1) ─── Many-to-Many ─── (Many) Courses
         └── (1) Many-to-One ─── (Many) Courses (as Admin)

Courses (1) ─── One-to-Many ─── (Many) Sheets
        └─── One-to-Many ─── (Many) Sessions

Sheets (1) ─── One-to-Many ─── (Many) Questions
       └─── Many-to-Many ─── (Many) Sessions

Sessions (1) ─── One-to-Many ─── (Many) Submissions
         └─── Many-to-Many ─── (Many) Sheets

Questions (1) ─── One-to-Many ─── (Many) TestCases
          ├─── One-to-Many ─── (Many) MCQOptions
          └─── One-to-Many ─── (Many) Submissions

Submissions (1) ─── One-to-Many ─── (Many) TestResults
```

### Entity Count
- **8 main entities**
- **12+ relationships** (one-to-many, many-to-many)
- **Cascade deletes** for test cases and MCQ options when questions deleted
- **Cascade deletes** for test results when submissions deleted

---

## ✨ Key Features

### 1. **Multi-Role System**
- **Admin**: Full system access, create courses
- **TA**: Manage courses, create sessions and questions
- **Student**: Participate in sessions, attempt problems

### 2. **Question Types**
- **Coding**: Execute code against test cases (Python, C++, Java)
- **MCQ**: Multiple choice with single correct answer
- **Short Answer**: Text-based responses
- **Diagram**: Diagram-based questions (placeholder)

### 3. **Automatic Grading**
- Instant feedback for MCQs and coding problems
- Test case execution and validation
- Score calculation with partial credit
- Detailed error messages

### 4. **Session Management**
- Schedule sessions with time windows
- Optional time limits per question
- Attempt limits per question
- Session status tracking (Draft → Upcoming → Active → Closed)
- Passcode protection

### 5. **Gamification** (Partially Implemented)
- XP rewards for correct answers
- Streak tracking
- Badge system (placeholder)
- Leaderboard
- Level progression

### 6. **Analytics**
- Question performance tracking
- Session analytics
- Student progress monitoring
- Accuracy metrics
- Participation rates

### 7. **Security**
- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control (RBAC)
- Protected API endpoints
- CORS configuration

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js (v18+)
- PostgreSQL (v12+)
- npm or yarn

### Backend Setup

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=bytebattle

# JWT
JWT_SECRET=your_jwt_secret
JWT_EXPIRATION=7d

# Node
NODE_ENV=development
PORT=5656

# Frontend
FRONTEND_URL=http://localhost:3000
EOF

# Create database
createdb bytebattle

# Run migrations (auto-sync in development)
npm run start:dev
```

### Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Create .env.local file
cat > .env.local << EOF
NEXT_PUBLIC_API_URL=http://localhost:5656
EOF

# Run development server
npm run dev
```

### Access Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:5656
- API Docs: http://localhost:5656/api

---

## 📡 API Endpoints

### Authentication
```
POST   /auth/register       - Register new user
POST   /auth/login          - User login
```

### Courses
```
GET    /courses             - Get all courses
GET    /courses/:id         - Get course details
POST   /courses             - Create course (ADMIN only)
PATCH  /courses/:id         - Update course (ADMIN only)
DELETE /courses/:id         - Delete course (ADMIN only)
POST   /courses/:id/enroll  - Student enrollment
```

### Sheets
```
GET    /sheets              - Get all sheets
GET    /sheets/:id          - Get sheet with questions
POST   /sheets              - Create sheet (TA only)
PATCH  /sheets/:id          - Update sheet (TA only)
DELETE /sheets/:id          - Delete sheet (TA only)
POST   /sheets/:id/clone    - Clone sheet
```

### Sessions
```
GET    /sessions            - Get all sessions
GET    /sessions/:id        - Get session details
POST   /sessions            - Create session (TA only)
PATCH  /sessions/:id        - Update session (TA only)
POST   /sessions/:id/publish - Publish session (TA only)
POST   /sessions/:id/close   - Close session (TA only)
```

### Questions
```
GET    /questions           - Get all questions
GET    /questions/:id       - Get question with test cases
POST   /questions           - Create question (TA only)
PATCH  /questions/:id       - Update question (TA only)
DELETE /questions/:id       - Delete question (TA only)
```

### Submissions
```
GET    /submissions         - Get user submissions
POST   /submissions         - Submit answer
GET    /submissions/:id     - Get submission details
```

### Analytics
```
GET    /analytics/sessions/:id              - Session analytics
GET    /analytics/sessions/:id/questions    - Question analytics
GET    /analytics/courses/:id               - Course analytics
```

---

## 📁 File Structure Breakdown

### Backend Files by Function

#### Authentication
- `src/auth/auth.service.ts` - 106 lines - Registration, login, token generation
- `src/auth/auth.controller.ts` - 27 lines - Auth endpoints
- `src/auth/entities/user.entity.ts` - 52 lines - User model with relationships

#### Core Services
- `src/courses/courses.service.ts` - 112 lines - Course business logic
- `src/sheets/sheets.service.ts` - 145 lines - Sheet CRUD + cloning
- `src/questions/questions.service.ts` - 203 lines - Question management
- `src/sessions/sessions.service.ts` - Variable - Session operations
- `src/submissions/submissions.service.ts` - 169 lines - Submission handling
- `src/analytics/analytics.service.ts` - 115 lines - Analytics calculations

#### Grading System
- `src/submissions/grader/grader.service.ts` - 110 lines - Main grader
- `src/submissions/grader/mcq-grader.service.ts` - 17 lines - MCQ logic
- `src/submissions/grader/code-runner/mock-code-runner.service.ts` - 51 lines - Code execution mock

#### Database Models (11 entities)
- `src/auth/entities/user.entity.ts` - User with roles
- `src/courses/entities/course.entity.ts` - Course with relationships
- `src/sheets/entities/sheet.entity.ts` - Sheet container
- `src/sessions/entities/session.entity.ts` - Learning session
- `src/questions/entities/question.entity.ts` - Question (4 types)
- `src/questions/entities/test-case.entity.ts` - Test cases for coding
- `src/questions/entities/mcq-option.entity.ts` - MCQ choices
- `src/submissions/entities/submission.entity.ts` - Student submission
- `src/submissions/entities/test-result.entity.ts` - Individual test result

#### Configuration
- `src/main.ts` - 27 lines - Application bootstrap
- `src/app.module.ts` - 45 lines - Root module with all imports
- `src/config/database.config.ts` - 37 lines - TypeORM setup
- `src/config/jwt.config.ts` - JWT configuration

### Frontend Files by Function

#### Core Setup
- `app/layout.tsx` - 44 lines - Root layout with fonts and providers
- `app/page.tsx` - 25 lines - Home redirect logic
- `lib/api.ts` - 52 lines - Axios setup with interceptors
- `lib/auth-context.tsx` - 60 lines - Auth context provider

#### Services (8 services)
- `services/auth.service.ts` - 93 lines - Auth API calls
- `services/course.service.ts` - 110 lines - Course operations
- `services/session.service.ts` - 150 lines - Session management
- `services/submission.service.ts` - 128 lines - Submission handling
- `services/sheet.service.ts` - Sheet operations
- `services/question.service.ts` - Question operations
- `services/analytics.service.ts` - 70 lines - Analytics API
- `services/gamification.service.ts` - 60 lines - Gamification (placeholder)

#### Pages & Components
- `app/student-dashboard/page.tsx` - 312 lines - Student dashboard
- `app/ta-dashboard/page.tsx` - TA dashboard
- `app/login/page.tsx` - Login page
- `app/profile/page.tsx` - User profile
- `app/leaderboard/page.tsx` - Global leaderboard
- `components/ui/` (10 components) - Reusable UI components
- `components/layout/` - Layout components like Navbar, ProtectedRoute

#### Types (9 type files)
- `types/user.types.ts` - User and auth types
- `types/course.types.ts` - Course interfaces
- `types/session.types.ts` - Session interfaces
- `types/sheet.types.ts` - Sheet interfaces
- `types/question.types.ts` - Question types and enums
- `types/submission.types.ts` - Submission types
- `types/analytics.types.ts` - Analytics interfaces
- `types/gamification.types.ts` - Gamification types
- `types/index.ts` - Barrel export

---

## 🧪 Testing

### Backend Testing

The backend includes comprehensive test suites:

```bash
# Unit tests
npm run test:unit

# E2E tests
npm run test:e2e

# Integration tests
npm run test:integration

# Specific feature tests
npm run test:e2e:auth        # Authentication tests
npm run test:e2e:courses     # Course tests
npm run test:e2e:submissions # Submission tests
npm run test:e2e:analytics   # Analytics tests
```

**Test Coverage:**
- Unit tests for services
- E2E tests for API endpoints
- Integration tests for complex workflows
- Student journey tests
- TA workflow tests

---

## 🔐 Security Features

1. **Authentication**
   - JWT tokens with expiration
   - Refresh token mechanism
   - Secure token storage

2. **Authorization**
   - Role-based access control (RBAC)
   - Route guards for authenticated endpoints
   - Row-level security for data access

3. **Data Protection**
   - Password hashing with bcrypt (10 rounds)
   - CORS enabled for frontend only
   - Input validation with class-validator
   - SQL injection prevention via TypeORM

4. **Session Security**
   - Optional session passcodes
   - Time-based access windows
   - Attempt limits

---

## 📊 Database Statistics

- **Total Entities**: 8 main entities
- **Total Relationships**: 12+ relationships
- **Cascade Operations**: Delete cascades for test cases and MCQ options
- **Indexes**: Automatically created for foreign keys

---

## 🚨 Current Limitations

1. **Code Execution**
   - Uses mock code runner (returns random results)
   - Real implementation would use Docker sandboxing

2. **Gamification**
   - Backend endpoints not fully implemented
   - Leaderboard returns empty array
   - Badge system is placeholder

3. **Analytics**
   - Partial implementation
   - Some metrics return default/empty values

4. **Question Types**
   - DIAGRAM type not implemented
   - SHORT_ANSWER basic implementation

---

## 🎯 Future Enhancements

1. Implement real code execution engine
2. Complete gamification system
3. Advanced analytics and reporting
4. Diagram question editor
5. Real-time collaboration
6. Mobile application
7. Machine learning for adaptive learning paths
8. Integration with version control systems

---

## 📝 Contributing

When adding features:
1. Follow NestJS architecture patterns
2. Create service/controller pairs
3. Write comprehensive tests
4. Add type definitions for all DTOs
5. Update API documentation
6. Follow ESLint configuration

---

## 📄 License

UNLICENSED (Private Project)

---

## 👥 Team & Support

For questions or issues, please refer to the project's issue tracker or contact the development team.

---

**Last Updated:** December 17, 2025

---

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [Next.js Documentation](https://nextjs.org/docs)
- [TypeORM Documentation](https://typeorm.io)
- [PostgreSQL Documentation](https://www.postgresql.org/docs)
- [TailwindCSS Documentation](https://tailwindcss.com/docs)

