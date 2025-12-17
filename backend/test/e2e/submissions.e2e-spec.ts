import request from 'supertest';
import { getHttpServer, cleanDatabase } from './e2e-setup';
import { createE2EAuthHelper, createE2EDataHelper, AuthResponse } from './helpers';
import { SupportedLanguage } from '../../src/questions/entities/question.entity';
import { SubmissionStatus } from '../../src/submissions/entities/submission.entity';

describe('Submissions E2E Tests', () => {
  const authHelper = createE2EAuthHelper();
  const dataHelper = createE2EDataHelper();
  let adminAuth: AuthResponse;
  let taAuth: AuthResponse;
  let studentAuth: AuthResponse;
  let student2Auth: AuthResponse;
  let courseId: string;
  let sheetId: string;
  let codingQuestionId: string;
  let mcqQuestionId: string;
  let mcqCorrectOptionId: string;
  let sessionId: string;

  beforeEach(async () => {
    await cleanDatabase();
    // Create users
    adminAuth = await authHelper.createAdmin();
    taAuth = await authHelper.createTA();
    studentAuth = await authHelper.createStudent();
    student2Auth = await authHelper.createStudent({ email: 'student2@test.com' });

    // Create course, sheet, questions, and active session
    const course = await dataHelper.createCourse(adminAuth.token);
    courseId = course.id;
    const sheet = await dataHelper.createSheet(taAuth.token, courseId);
    sheetId = sheet.id;

    const codingQuestion = await dataHelper.createCodingQuestion(taAuth.token, sheetId, {
      title: 'Sum Two Numbers',
      testCases: [
        { input: '1 2', expectedOutput: '3', isHidden: false, points: 5 },
        { input: '5 10', expectedOutput: '15', isHidden: true, points: 5 },
      ],
    });
    codingQuestionId = codingQuestion.id;

    const mcqQuestion = await dataHelper.createMCQQuestion(taAuth.token, sheetId, {
      title: 'MCQ Test',
      mcqOptions: [
        { text: 'Correct Answer', isCorrect: true },
        { text: 'Wrong Answer 1', isCorrect: false },
        { text: 'Wrong Answer 2', isCorrect: false },
      ],
    });
    mcqQuestionId = mcqQuestion.id;
    mcqCorrectOptionId = mcqQuestion.mcqOptions?.find((opt) => opt.isCorrect)?.id || '';

    const session = await dataHelper.createActiveSession(taAuth.token, courseId, [sheetId]);
    sessionId = session.id;
  });

  describe('POST /submissions (Coding Submissions)', () => {
    it('should submit a coding answer as student', async () => {
      const submissionData = {
        questionId: codingQuestionId,
        sessionId: sessionId,
        code: 'def solve(a, b):\n    return a + b',
        language: SupportedLanguage.PYTHON,
      };

      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send(submissionData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.questionId).toBe(codingQuestionId);
      expect(response.body.sessionId).toBe(sessionId);
      expect(response.body.userId).toBe(studentAuth.user.id);
      expect(response.body.code).toBe(submissionData.code);
      expect(response.body.attemptNumber).toBe(1);
    });

    it('should increment attempt number on multiple submissions', async () => {
      const submissionData = {
        questionId: codingQuestionId,
        sessionId: sessionId,
        code: 'print("attempt 1")',
        language: SupportedLanguage.PYTHON,
      };

      // First submission
      const response1 = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send(submissionData);

      expect(response1.status).toBe(201);
      expect(response1.body.attemptNumber).toBe(1);

      // Second submission
      const response2 = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({ ...submissionData, code: 'print("attempt 2")' });

      expect(response2.status).toBe(201);
      expect(response2.body.attemptNumber).toBe(2);

      // Third submission
      const response3 = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({ ...submissionData, code: 'print("attempt 3")' });

      expect(response3.status).toBe(201);
      expect(response3.body.attemptNumber).toBe(3);
    });

    it('should enforce maxAttempts limit', async () => {
      // Create session with max 2 attempts
      const limitedSession = await dataHelper.createActiveSession(taAuth.token, courseId, [sheetId], {
        title: 'Limited Attempts Session',
        maxAttempts: 2,
      });

      const submissionData = {
        questionId: codingQuestionId,
        sessionId: limitedSession.id,
        code: 'test code',
        language: SupportedLanguage.PYTHON,
      };

      // First submission
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send(submissionData);

      // Second submission
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send(submissionData);

      // Third submission should fail
      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send(submissionData);

      expect(response.status).toBe(400);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .post('/submissions')
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'test',
        });

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent question', async () => {
      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: '00000000-0000-0000-0000-000000000000',
          sessionId: sessionId,
          code: 'test',
        });

      expect(response.status).toBe(404);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          // Missing sessionId
        });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /submissions (MCQ Submissions)', () => {
    it('should submit an MCQ answer with correct option', async () => {
      const submissionData = {
        questionId: mcqQuestionId,
        sessionId: sessionId,
        selectedOptionId: mcqCorrectOptionId,
      };

      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send(submissionData);

      expect(response.status).toBe(201);
      expect(response.body.questionId).toBe(mcqQuestionId);
      expect(response.body.selectedOptionId).toBe(mcqCorrectOptionId);
      expect(response.body.status).toBe(SubmissionStatus.PASSED);
    });

    it('should submit an MCQ answer with wrong option', async () => {
      // Get a wrong option
      const questionResponse = await request(getHttpServer())
        .get(`/questions/${mcqQuestionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      const wrongOption = questionResponse.body.mcqOptions?.find((opt: any) => !opt.isCorrect);

      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: wrongOption.id,
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe(SubmissionStatus.FAILED);
    });
  });

  describe('GET /submissions', () => {
    it('should return submissions filtered by sessionId for student', async () => {
      // Create submissions as student1
      const sub1Response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'student 1 code',
        });

      const sub2Response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      expect(sub1Response.status).toBe(201);
      expect(sub2Response.status).toBe(201);

      // Query submissions by sessionId as the student who created them
      const response = await request(getHttpServer())
        .get(`/submissions?sessionId=${sessionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(2);
      response.body.forEach((sub: any) => {
        expect(sub.sessionId).toBe(sessionId);
        expect(sub.userId).toBe(studentAuth.user.id);
      });
    });

    it('should filter submissions by sessionId and questionId', async () => {
      // Create submissions as student
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'test code 1',
        });

      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'test code 2',
        });

      // Query with both filters as the student
      const response = await request(getHttpServer())
        .get(`/submissions?sessionId=${sessionId}&questionId=${codingQuestionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(2);
      response.body.forEach((sub: any) => {
        expect(sub.questionId).toBe(codingQuestionId);
        expect(sub.sessionId).toBe(sessionId);
      });
    });

    it('should return own submissions for student', async () => {
      const response = await request(getHttpServer())
        .get('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      response.body.forEach((sub: any) => {
        expect(sub.userId).toBe(studentAuth.user.id);
      });
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get('/submissions');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /submissions/:id', () => {
    let submissionId: string;

    beforeEach(async () => {
      const createResponse = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'test submission code',
          language: SupportedLanguage.PYTHON,
        });

      submissionId = createResponse.body.id;
    });

    it('should return a single submission by ID', async () => {
      const response = await request(getHttpServer())
        .get(`/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(submissionId);
      expect(response.body.code).toBe('test submission code');
    });

    it('should return submission with relations', async () => {
      const response = await request(getHttpServer())
        .get(`/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('question');
      expect(response.body).toHaveProperty('session');
      expect(response.body).toHaveProperty('user');
    });

    it('should return 404 for non-existent submission', async () => {
      const response = await request(getHttpServer())
        .get('/submissions/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(404);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get(`/submissions/${submissionId}`);

      expect(response.status).toBe(401);
    });
  });

  describe('Submission Session Validation', () => {
    it('should reject submission to closed session', async () => {
      // Create a closed session (in the past)
      const now = new Date();
      const closedSessionResponse = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Closed Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() - 1000 * 60 * 60 * 48).toISOString(), // 48 hours ago
          closesAt: new Date(now.getTime() - 1000 * 60 * 60).toISOString(), // 1 hour ago
        });

      // Publish it
      await request(getHttpServer())
        .post(`/sessions/${closedSessionResponse.body.id}/publish`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      // Try to submit to closed session
      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: closedSessionResponse.body.id,
          code: 'test',
        });

      expect(response.status).toBe(400);
    });

    it('should reject submission to upcoming session', async () => {
      // Create an upcoming session (opens in future)
      const now = new Date();
      const upcomingSessionResponse = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Upcoming Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString(), // Opens tomorrow
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 48).toISOString(), // Closes in 2 days
        });

      // Session status should be UPCOMING since opensAt is in the future
      expect(upcomingSessionResponse.body.status).toBe('UPCOMING');

      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: upcomingSessionResponse.body.id,
          code: 'test',
        });

      // Should reject because session is not ACTIVE
      expect(response.status).toBe(400);
    });
  });

  describe('Submission Scoring', () => {
    it('should return score for MCQ submission', async () => {
      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('score');
      expect(response.body).toHaveProperty('maxScore');
    });

    it('should return score for coding submission', async () => {
      const response = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'print("hello")',
          language: SupportedLanguage.PYTHON,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('score');
      expect(response.body).toHaveProperty('maxScore');
    });
  });

  describe('Multiple Users Submissions', () => {
    it('should handle submissions from multiple users independently', async () => {
      // Student 1 submits
      const response1 = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'student 1 answer',
        });

      // Student 2 submits
      const response2 = await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${student2Auth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'student 2 answer',
        });

      expect(response1.status).toBe(201);
      expect(response2.status).toBe(201);
      expect(response1.body.userId).toBe(studentAuth.user.id);
      expect(response2.body.userId).toBe(student2Auth.user.id);
      expect(response1.body.attemptNumber).toBe(1);
      expect(response2.body.attemptNumber).toBe(1);
    });
  });
});

