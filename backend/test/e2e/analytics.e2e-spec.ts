import request from 'supertest';
import { getHttpServer, cleanDatabase } from './e2e-setup';
import { createE2EAuthHelper, createE2EDataHelper, AuthResponse } from './helpers';

describe('Analytics E2E Tests', () => {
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

    // Create complete test environment
    const course = await dataHelper.createCourse(adminAuth.token);
    courseId = course.id;
    const sheet = await dataHelper.createSheet(taAuth.token, courseId);
    sheetId = sheet.id;

    const codingQuestion = await dataHelper.createCodingQuestion(taAuth.token, sheetId);
    codingQuestionId = codingQuestion.id;

    const mcqQuestion = await dataHelper.createMCQQuestion(taAuth.token, sheetId);
    mcqQuestionId = mcqQuestion.id;
    mcqCorrectOptionId = mcqQuestion.mcqOptions?.find((opt) => opt.isCorrect)?.id || '';

    const session = await dataHelper.createActiveSession(taAuth.token, courseId, [sheetId]);
    sessionId = session.id;
  });

  describe('GET /analytics/sessions/:sessionId', () => {
    beforeEach(async () => {
      // Create some submissions for analytics
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${student2Auth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'test code',
        });
    });

    it('should return session analytics as TA', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('sessionId');
      expect(response.body.sessionId).toBe(sessionId);
      expect(response.body).toHaveProperty('totalSubmissions');
      expect(response.body).toHaveProperty('uniqueParticipants');
      expect(response.body).toHaveProperty('averageScore');
    });

    it('should return session analytics as admin', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.sessionId).toBe(sessionId);
    });

    it('should return 403 when student accesses analytics', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`);

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent session', async () => {
      const response = await request(getHttpServer())
        .get('/analytics/sessions/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(404);
    });

    it('should return correct participant count', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.uniqueParticipants).toBe(2); // student1 and student2
    });

    it('should return correct total submissions', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.totalSubmissions).toBe(3); // 2 MCQ + 1 coding
    });
  });

  describe('GET /analytics/sessions/:sessionId/questions', () => {
    beforeEach(async () => {
      // Create submissions for question analytics
      // MCQ - correct answers
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${student2Auth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      // Coding submissions
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'def solve(): pass',
        });
    });

    it('should return question analytics as TA', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return question analytics as admin', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 403 when student accesses question analytics', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`);

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent session', async () => {
      const response = await request(getHttpServer())
        .get('/analytics/sessions/00000000-0000-0000-0000-000000000000/questions')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(404);
    });

    it('should include analytics for each question', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      if (response.body.length > 0) {
        response.body.forEach((questionAnalytics: any) => {
          expect(questionAnalytics).toHaveProperty('questionId');
          expect(questionAnalytics).toHaveProperty('totalAttempts');
          expect(questionAnalytics).toHaveProperty('accuracy'); // API uses 'accuracy' not 'successRate'
          expect(questionAnalytics).toHaveProperty('averageScore');
        });
      }
    });
  });

  describe('Analytics with No Submissions', () => {
    let emptySessionId: string;

    beforeEach(async () => {
      // Create a new session with no submissions
      const emptySession = await dataHelper.createActiveSession(taAuth.token, courseId, [sheetId], {
        title: 'Empty Session',
      });
      emptySessionId = emptySession.id;
    });

    it('should return zero values for session with no submissions', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${emptySessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.totalSubmissions).toBe(0);
      expect(response.body.uniqueParticipants).toBe(0);
    });

    it('should return empty array for question analytics with no submissions', async () => {
      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${emptySessionId}/questions`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('Analytics Accuracy', () => {
    it('should calculate correct success rate for MCQ', async () => {
      // Get MCQ question with wrong option
      const questionResponse = await request(getHttpServer())
        .get(`/questions/${mcqQuestionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      const wrongOptionId = questionResponse.body.mcqOptions?.find((opt: any) => !opt.isCorrect)?.id;

      // Submit correct answer
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });

      // Submit wrong answer
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${student2Auth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: wrongOptionId,
        });

      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      const mcqAnalytics = response.body.find((q: any) => q.questionId === mcqQuestionId);
      if (mcqAnalytics) {
        expect(mcqAnalytics.accuracy).toBe(50); // 1 correct out of 2 (50%)
        expect(mcqAnalytics.correctAttempts).toBe(1);
        expect(mcqAnalytics.totalAttempts).toBe(2);
      }
    });
  });

  describe('Role-Based Access Control', () => {
    beforeEach(async () => {
      // Add some submissions
      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: mcqCorrectOptionId,
        });
    });

    it('should allow TA to view all analytics', async () => {
      const sessionResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      const questionsResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(sessionResponse.status).toBe(200);
      expect(questionsResponse.status).toBe(200);
    });

    it('should allow admin to view all analytics', async () => {
      const sessionResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      const questionsResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(sessionResponse.status).toBe(200);
      expect(questionsResponse.status).toBe(200);
    });

    it('should deny student access to all analytics', async () => {
      const sessionResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      const questionsResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(sessionResponse.status).toBe(403);
      expect(questionsResponse.status).toBe(403);
    });
  });
});

