import request from 'supertest';
import { getHttpServer, cleanDatabase } from './e2e-setup';
import { createE2EAuthHelper, createE2EDataHelper, AuthResponse } from './helpers';
import { SessionStatus } from '../../src/sessions/entities/session.entity';

describe('Sessions E2E Tests', () => {
  const authHelper = createE2EAuthHelper();
  const dataHelper = createE2EDataHelper();
  let adminAuth: AuthResponse;
  let taAuth: AuthResponse;
  let studentAuth: AuthResponse;
  let courseId: string;
  let sheetId: string;

  beforeEach(async () => {
    await cleanDatabase();
    // Create users
    adminAuth = await authHelper.createAdmin();
    taAuth = await authHelper.createTA();
    studentAuth = await authHelper.createStudent();

    // Create course and sheet
    const course = await dataHelper.createCourse(adminAuth.token);
    courseId = course.id;
    const sheet = await dataHelper.createSheet(taAuth.token, courseId);
    sheetId = sheet.id;

    // Add questions to the sheet
    await dataHelper.createCodingQuestion(taAuth.token, sheetId);
    await dataHelper.createMCQQuestion(taAuth.token, sheetId);
  });

  describe('POST /sessions', () => {
    it('should create a session as TA', async () => {
      const now = new Date();
      const sessionData = {
        title: 'Week 1 Quiz',
        description: 'First quiz of the semester',
        courseId: courseId,
        sheetIds: [sheetId],
        opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(), // 1 hour from now
        closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(), // 3 hours from now
        timeLimitMinutes: 60,
        maxAttempts: 3,
        xpReward: 100,
      };

      const response = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send(sessionData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe(sessionData.title);
      expect(response.body.description).toBe(sessionData.description);
      expect(response.body.courseId).toBe(courseId);
      // Status is auto-calculated from dates: UPCOMING if in future, ACTIVE if current, CLOSED if past
      expect(response.body.status).toBe(SessionStatus.UPCOMING);
      expect(response.body.timeLimitMinutes).toBe(60);
      expect(response.body.maxAttempts).toBe(3);
    });

    it('should return 403 when admin creates session', async () => {
      const now = new Date();
      const response = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({
          title: 'Admin Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      expect(response.status).toBe(403);
    });

    it('should return 403 when student creates session', async () => {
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

    it('should return 401 without authentication', async () => {
      const now = new Date();
      const response = await request(getHttpServer())
        .post('/sessions')
        .send({
          title: 'Unauth Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      expect(response.status).toBe(401);
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Incomplete Session',
          // Missing courseId, sheetIds, opensAt, closesAt
        });

      expect(response.status).toBe(400);
    });

    it('should create session with passcode', async () => {
      const now = new Date();
      const response = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Protected Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
          passcode: 'SECRET123',
        });

      expect(response.status).toBe(201);
      expect(response.body.passcode).toBe('SECRET123');
    });

    it('should create session with max participants', async () => {
      const now = new Date();
      const response = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Limited Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
          maxParticipants: 50,
        });

      expect(response.status).toBe(201);
      expect(response.body.maxParticipants).toBe(50);
    });
  });

  describe('GET /sessions', () => {
    beforeEach(async () => {
      const now = new Date();
      // Create some sessions
      await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Session 1',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Session 2',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 27).toISOString(),
        });
    });

    it('should return all sessions', async () => {
      const response = await request(getHttpServer())
        .get('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
    });

    it('should filter sessions by courseId', async () => {
      // Create another course with a session
      const course2 = await dataHelper.createCourse(adminAuth.token, { code: 'C002' });
      const sheet2 = await dataHelper.createSheet(taAuth.token, course2.id);
      const now = new Date();
      await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Other Course Session',
          courseId: course2.id,
          sheetIds: [sheet2.id],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      const response = await request(getHttpServer())
        .get(`/sessions?courseId=${courseId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
      response.body.forEach((session: any) => {
        expect(session.courseId).toBe(courseId);
      });
    });

    it('should return sessions for student', async () => {
      const response = await request(getHttpServer())
        .get('/sessions')
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get('/sessions');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /sessions/:id', () => {
    let sessionId: string;

    beforeEach(async () => {
      const now = new Date();
      const createResponse = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Test Session',
          description: 'Test Description',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      sessionId = createResponse.body.id;
    });

    it('should return a single session by ID', async () => {
      const response = await request(getHttpServer())
        .get(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(sessionId);
      expect(response.body.title).toBe('Test Session');
    });

    it('should return session with sheets', async () => {
      const response = await request(getHttpServer())
        .get(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('sheets');
    });

    it('should return 404 for non-existent session', async () => {
      const response = await request(getHttpServer())
        .get('/sessions/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(404);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get(`/sessions/${sessionId}`);

      expect(response.status).toBe(401);
    });
  });

  describe('PATCH /sessions/:id', () => {
    let sessionId: string;

    beforeEach(async () => {
      const now = new Date();
      const createResponse = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Original Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      sessionId = createResponse.body.id;
    });

    it('should update session as TA', async () => {
      const response = await request(getHttpServer())
        .patch(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Updated Session',
          description: 'Updated Description',
        });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated Session');
      expect(response.body.description).toBe('Updated Description');
    });

    it('should return 403 when admin updates', async () => {
      const response = await request(getHttpServer())
        .patch(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({
          title: 'Admin Update',
        });

      expect(response.status).toBe(403);
    });

    it('should return 403 when student updates', async () => {
      const response = await request(getHttpServer())
        .patch(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          title: 'Student Update',
        });

      expect(response.status).toBe(403);
    });

    it('should update time limit', async () => {
      const response = await request(getHttpServer())
        .patch(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          timeLimitMinutes: 90,
        });

      expect(response.status).toBe(200);
      expect(response.body.timeLimitMinutes).toBe(90);
    });

    it('should update max attempts', async () => {
      const response = await request(getHttpServer())
        .patch(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          maxAttempts: 5,
        });

      expect(response.status).toBe(200);
      expect(response.body.maxAttempts).toBe(5);
    });

    it('should return 404 for non-existent session', async () => {
      const response = await request(getHttpServer())
        .patch('/sessions/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Update Non-Existent',
        });

      expect(response.status).toBe(404);
    });
  });

  describe('POST /sessions/:id/publish', () => {
    let sessionId: string;

    beforeEach(async () => {
      const now = new Date();
      const createResponse = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Draft Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() - 1000 * 60 * 60).toISOString(), // 1 hour ago (already open)
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      sessionId = createResponse.body.id;
    });

    it('should publish session as TA', async () => {
      const response = await request(getHttpServer())
        .post(`/sessions/${sessionId}/publish`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(201);
      expect([SessionStatus.UPCOMING, SessionStatus.ACTIVE]).toContain(response.body.status);
    });

    it('should return 403 when admin publishes', async () => {
      const response = await request(getHttpServer())
        .post(`/sessions/${sessionId}/publish`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should return 403 when student publishes', async () => {
      const response = await request(getHttpServer())
        .post(`/sessions/${sessionId}/publish`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .post(`/sessions/${sessionId}/publish`);

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent session', async () => {
      const response = await request(getHttpServer())
        .post('/sessions/00000000-0000-0000-0000-000000000000/publish')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(404);
    });
  });

  describe('Session Lifecycle', () => {
    it('should create session with auto-calculated status based on dates', async () => {
      const now = new Date();

      // Create session with dates in the past-to-future window (ACTIVE)
      const createResponse = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Lifecycle Test Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() - 1000 * 60 * 60).toISOString(), // Already open
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString(),
        });

      expect(createResponse.status).toBe(201);
      // Status is auto-calculated: ACTIVE since opensAt is in past and closesAt is in future
      expect(createResponse.body.status).toBe(SessionStatus.ACTIVE);
      const sessionId = createResponse.body.id;

      // Update session
      const updateResponse = await request(getHttpServer())
        .patch(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          description: 'Updated description',
        });

      expect(updateResponse.status).toBe(200);

      // Publish session (recalculates status)
      const publishResponse = await request(getHttpServer())
        .post(`/sessions/${sessionId}/publish`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(publishResponse.status).toBe(201);
      expect([SessionStatus.UPCOMING, SessionStatus.ACTIVE]).toContain(publishResponse.body.status);
    });

    it('should create session with multiple sheets', async () => {
      // Create additional sheet
      const sheet2 = await dataHelper.createSheet(taAuth.token, courseId, { title: 'Sheet 2' });

      const now = new Date();
      const response = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Multi-Sheet Session',
          courseId: courseId,
          sheetIds: [sheetId, sheet2.id],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      expect(response.status).toBe(201);
    });
  });
});

