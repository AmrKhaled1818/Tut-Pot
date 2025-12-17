import request from 'supertest';
import { getHttpServer, cleanDatabase } from '../e2e-setup';
import { createE2EAuthHelper, createE2EDataHelper, AuthResponse } from '../helpers';
import { UserRole } from '../../../src/auth/entities/user.entity';
import { SupportedLanguage } from '../../../src/questions/entities/question.entity';
import { SubmissionStatus } from '../../../src/submissions/entities/submission.entity';

/**
 * Student Journey E2E Tests
 * 
 * Tests the complete student experience from registration to completing assignments:
 * 1. Register as a student
 * 2. Login and get JWT token
 * 3. Browse available courses
 * 4. View active sessions
 * 5. View questions in a session
 * 6. Submit answers (MCQ and Coding)
 * 7. View submission results
 * 8. View personal progress
 */
describe('Student Journey E2E Tests', () => {
  const authHelper = createE2EAuthHelper();
  const dataHelper = createE2EDataHelper();
  let adminAuth: AuthResponse;
  let taAuth: AuthResponse;
  let courseId: string;
  let sheetId: string;
  let codingQuestionId: string;
  let mcqQuestionId: string;
  let mcqCorrectOptionId: string;
  let mcqWrongOptionId: string;
  let sessionId: string;

  beforeEach(async () => {
    await cleanDatabase();
    // Setup environment by admin and TA
    adminAuth = await authHelper.createAdmin();
    taAuth = await authHelper.createTA();

    // Create course, sheet, questions, and active session
    const course = await dataHelper.createCourse(adminAuth.token, {
      name: 'Introduction to Programming',
      code: 'CS101',
    });
    courseId = course.id;

    const sheet = await dataHelper.createSheet(taAuth.token, courseId, {
      title: 'Week 1: Basic Exercises',
    });
    sheetId = sheet.id;

    const codingQuestion = await dataHelper.createCodingQuestion(taAuth.token, sheetId, {
      title: 'Add Two Numbers',
      description: 'Write a function that adds two numbers and returns the result.',
      testCases: [
        { input: '2 3', expectedOutput: '5', isHidden: false, points: 5 },
        { input: '0 0', expectedOutput: '0', isHidden: true, points: 5 },
      ],
    });
    codingQuestionId = codingQuestion.id;

    const mcqQuestion = await dataHelper.createMCQQuestion(taAuth.token, sheetId, {
      title: 'What is 2+2?',
      description: 'Choose the correct answer.',
      mcqOptions: [
        { text: '3', isCorrect: false },
        { text: '4', isCorrect: true },
        { text: '5', isCorrect: false },
        { text: '22', isCorrect: false },
      ],
    });
    mcqQuestionId = mcqQuestion.id;
    const correctOpt = mcqQuestion.mcqOptions?.find((opt) => opt.isCorrect);
    const wrongOpt = mcqQuestion.mcqOptions?.find((opt) => !opt.isCorrect);
    mcqCorrectOptionId = correctOpt?.id || '';
    mcqWrongOptionId = wrongOpt?.id || '';

    const session = await dataHelper.createActiveSession(taAuth.token, courseId, [sheetId], {
      title: 'Week 1 Quiz',
    });
    sessionId = session.id;
  });

  describe('Complete Student Journey', () => {
    it('should complete full student workflow: register -> submit -> view results', async () => {
      // Step 1: Register as a new student
      const registerResponse = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'newstudent@university.edu',
          password: 'securePass123',
          name: 'John Doe',
          role: UserRole.STUDENT,
        });

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body).toHaveProperty('token');
      expect(registerResponse.body.user.role).toBe(UserRole.STUDENT);
      const studentToken = registerResponse.body.token;
      const studentId = registerResponse.body.user.id;

      // Step 2: Login with credentials (verify login works)
      const loginResponse = await request(getHttpServer())
        .post('/auth/login')
        .send({
          email: 'newstudent@university.edu',
          password: 'securePass123',
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.user.id).toBe(studentId);

      // Step 3: Browse available courses
      const coursesResponse = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(coursesResponse.status).toBe(200);
      expect(coursesResponse.body.length).toBeGreaterThan(0);
      const course = coursesResponse.body.find((c: any) => c.id === courseId);
      expect(course).toBeDefined();
      expect(course.name).toBe('Introduction to Programming');

      // Step 4: View active sessions
      const sessionsResponse = await request(getHttpServer())
        .get(`/sessions?courseId=${courseId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(sessionsResponse.status).toBe(200);
      const activeSession = sessionsResponse.body.find((s: any) => s.id === sessionId);
      expect(activeSession).toBeDefined();

      // Step 5: View session details with sheets
      const sessionDetailsResponse = await request(getHttpServer())
        .get(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(sessionDetailsResponse.status).toBe(200);
      expect(sessionDetailsResponse.body.title).toBe('Week 1 Quiz');

      // Step 6: View questions in the sheet
      const questionsResponse = await request(getHttpServer())
        .get(`/questions?sheetId=${sheetId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(questionsResponse.status).toBe(200);
      expect(questionsResponse.body.length).toBe(2);

      // Step 7: View individual question details
      const codingQuestionResponse = await request(getHttpServer())
        .get(`/questions/${codingQuestionId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(codingQuestionResponse.status).toBe(200);
      expect(codingQuestionResponse.body.title).toBe('Add Two Numbers');

      // Step 8: Submit MCQ answer (correct)
      const mcqSubmissionResponse = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      expect(mcqSubmissionResponse.status).toBe(201);
      expect(mcqSubmissionResponse.body.status).toBe(SubmissionStatus.PASSED);
      const mcqSubmissionId = mcqSubmissionResponse.body.id;

      // Step 9: Submit coding answer
      const codingSubmissionResponse = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'def add(a, b):\n    return a + b',
          language: SupportedLanguage.PYTHON,
        });

      expect(codingSubmissionResponse.status).toBe(201);
      const codingSubmissionId = codingSubmissionResponse.body.id;

      // Step 10: View submission results
      const mcqResultResponse = await request(getHttpServer())
        .get(`/submissions/${mcqSubmissionId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(mcqResultResponse.status).toBe(200);
      expect(mcqResultResponse.body.status).toBe(SubmissionStatus.PASSED);

      const codingResultResponse = await request(getHttpServer())
        .get(`/submissions/${codingSubmissionId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(codingResultResponse.status).toBe(200);

      // Step 11: View all personal submissions
      const mySubmissionsResponse = await request(getHttpServer())
        .get('/submissions')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(mySubmissionsResponse.status).toBe(200);
      expect(mySubmissionsResponse.body.length).toBe(2);
      mySubmissionsResponse.body.forEach((sub: any) => {
        expect(sub.userId).toBe(studentId);
      });
    });
  });

  describe('Student Retry Flow', () => {
    it('should allow student to retry after wrong answer', async () => {
      const studentAuth = await authHelper.createStudent();

      // First attempt - wrong answer
      const wrongAttemptResponse = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqWrongOptionId,
        });

      expect(wrongAttemptResponse.status).toBe(201);
      expect(wrongAttemptResponse.body.status).toBe(SubmissionStatus.FAILED);
      expect(wrongAttemptResponse.body.attemptNumber).toBe(1);

      // Second attempt - correct answer
      const correctAttemptResponse = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      expect(correctAttemptResponse.status).toBe(201);
      expect(correctAttemptResponse.body.status).toBe(SubmissionStatus.PASSED);
      expect(correctAttemptResponse.body.attemptNumber).toBe(2);
    });
  });

  describe('Student Access Restrictions', () => {
    let studentAuth: AuthResponse;

    beforeEach(async () => {
      studentAuth = await authHelper.createStudent();
    });

    it('should not allow student to create courses', async () => {
      const response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          name: 'Student Course',
          code: 'SC001',
        });

      expect(response.status).toBe(403);
    });

    it('should not allow student to create sheets', async () => {
      const response = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          title: 'Student Sheet',
          courseId: courseId,
        });

      expect(response.status).toBe(403);
    });

    it('should not allow student to create questions', async () => {
      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          sheetId: sheetId,
          type: 'MCQ',
          title: 'Student Question',
          description: 'Test',
          difficulty: 'EASY',
          points: 5,
        });

      expect(response.status).toBe(403);
    });

    it('should not allow student to create sessions', async () => {
      const now = new Date();
      const response = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          title: 'Student Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      expect(response.status).toBe(403);
    });

    it('should not allow student to view analytics', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(403);
    });
  });

  describe('Multiple Students Same Session', () => {
    it('should handle multiple students submitting to same session', async () => {
      const student1 = await authHelper.createStudent({ email: 'student1@test.com' });
      const student2 = await authHelper.createStudent({ email: 'student2@test.com' });
      const student3 = await authHelper.createStudent({ email: 'student3@test.com' });

      // All students submit to the same question
      const submission1 = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${student1.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      const submission2 = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${student2.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqWrongOptionId,
        });

      const submission3 = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${student3.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      expect(submission1.status).toBe(201);
      expect(submission2.status).toBe(201);
      expect(submission3.status).toBe(201);

      // Each student should only see their own submissions
      const student1Submissions = await request(getHttpServer())
        .get('/submissions')
        .set('Authorization', `Bearer ${student1.token}`);

      expect(student1Submissions.body.length).toBe(1);
      expect(student1Submissions.body[0].userId).toBe(student1.user.id);

      const student2Submissions = await request(getHttpServer())
        .get('/submissions')
        .set('Authorization', `Bearer ${student2.token}`);

      expect(student2Submissions.body.length).toBe(1);
      expect(student2Submissions.body[0].userId).toBe(student2.user.id);
    });
  });

  describe('Student Session Navigation', () => {
    it('should allow student to browse and filter sessions', async () => {
      const studentAuth = await authHelper.createStudent();

      // Get all sessions
      const allSessionsResponse = await request(getHttpServer())
        .get('/sessions')
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(allSessionsResponse.status).toBe(200);

      // Filter by course
      const courseSessionsResponse = await request(getHttpServer())
        .get(`/sessions?courseId=${courseId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(courseSessionsResponse.status).toBe(200);
      courseSessionsResponse.body.forEach((session: any) => {
        expect(session.courseId).toBe(courseId);
      });
    });

    it('should allow student to view session with questions', async () => {
      const studentAuth = await authHelper.createStudent();

      const sessionResponse = await request(getHttpServer())
        .get(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(sessionResponse.status).toBe(200);
      expect(sessionResponse.body).toHaveProperty('sheets');
    });
  });
});

