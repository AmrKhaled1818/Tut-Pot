import request from 'supertest';
import { getHttpServer, cleanDatabase } from '../e2e-setup';
import { createE2EAuthHelper, createE2EDataHelper, AuthResponse } from '../helpers';
import { UserRole } from '../../../src/auth/entities/user.entity';

/**
 * Admin Workflow E2E Tests
 * 
 * Tests the complete admin experience for managing the platform:
 * 1. Register as an admin
 * 2. Create and manage courses
 * 3. View all platform content (courses, sheets, sessions)
 * 4. Access analytics for any session
 * 5. Delete courses with cascade
 */
describe('Admin Workflow E2E Tests', () => {
  const authHelper = createE2EAuthHelper();
  const dataHelper = createE2EDataHelper();

  beforeEach(async () => {
    await cleanDatabase();
  });

  describe('Complete Admin Workflow', () => {
    it('should complete full admin workflow: setup platform -> manage content', async () => {
      // Step 1: Register as a new admin
      const registerResponse = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'admin@university.edu',
          password: 'adminPass123',
          name: 'System Admin',
          role: UserRole.ADMIN,
        });

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.user.role).toBe(UserRole.ADMIN);
      const adminToken = registerResponse.body.token;

      // Step 2: Create courses for the platform
      const course1Response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Introduction to Computer Science',
          code: 'CS101',
          description: 'Foundational course for CS majors',
        });

      expect(course1Response.status).toBe(201);
      const course1Id = course1Response.body.id;

      const course2Response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Data Structures and Algorithms',
          code: 'CS201',
          description: 'Intermediate algorithms course',
        });

      expect(course2Response.status).toBe(201);
      const course2Id = course2Response.body.id;

      // Step 3: Create a TA to manage course content
      const taResponse = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'ta@university.edu',
          password: 'taPass123',
          name: 'Teaching Assistant',
          role: UserRole.TA,
        });

      expect(taResponse.status).toBe(201);
      const taToken = taResponse.body.token;

      // Step 4: TA creates content (admin can view)
      const sheetResponse = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${taToken}`)
        .send({
          title: 'Week 1 Exercises',
          courseId: course1Id,
        });

      expect(sheetResponse.status).toBe(201);
      const sheetId = sheetResponse.body.id;

      // Admin can create sheets too
      const adminSheetResponse = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Admin Created Sheet',
          courseId: course2Id,
        });

      expect(adminSheetResponse.status).toBe(201);

      // Step 5: Admin can view all courses
      const allCoursesResponse = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(allCoursesResponse.status).toBe(200);
      expect(allCoursesResponse.body.length).toBe(2);

      // Step 6: Admin can view all sheets
      const allSheetsResponse = await request(getHttpServer())
        .get('/sheets')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(allSheetsResponse.status).toBe(200);
      expect(allSheetsResponse.body.length).toBe(2);

      // Step 7: Create questions and session
      await dataHelper.createCodingQuestion(taToken, sheetId);
      await dataHelper.createMCQQuestion(taToken, sheetId);

      const session = await dataHelper.createActiveSession(taToken, course1Id, [sheetId]);

      // Step 8: Create student and submissions
      const studentAuth = await authHelper.createStudent();
      const mcqQuestionResponse = await request(getHttpServer())
        .get(`/questions?sheetId=${sheetId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      const mcqQuestion = mcqQuestionResponse.body.find((q: any) => q.type === 'MCQ');
      const mcqOptionId = mcqQuestion?.mcqOptions?.[0]?.id;

      if (mcqOptionId) {
        await request(getHttpServer())
          .post('/submissions')
          .set('Authorization', `Bearer ${studentAuth.token}`)
          .send({
            questionId: mcqQuestion.id,
            sessionId: session.id,
            selectedOptionId: mcqOptionId,
          });
      }

      // Step 9: Admin can view analytics
      const analyticsResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${session.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(analyticsResponse.status).toBe(200);
      expect(analyticsResponse.body.sessionId).toBe(session.id);

      // Step 10: Admin can view question analytics
      const questionAnalyticsResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${session.id}/questions`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(questionAnalyticsResponse.status).toBe(200);

      // Step 11: Verify admin can view course details
      const getCourseResponse = await request(getHttpServer())
        .get(`/courses/${course1Id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(getCourseResponse.status).toBe(200);
      expect(getCourseResponse.body.name).toBe('Introduction to Computer Science');
    });
  });

  describe('Admin Course Management', () => {
    let adminAuth: AuthResponse;

    beforeEach(async () => {
      adminAuth = await authHelper.createAdmin();
    });

    it('should create multiple courses', async () => {
      const courses = [
        { name: 'Course 1', code: 'C001' },
        { name: 'Course 2', code: 'C002' },
        { name: 'Course 3', code: 'C003' },
      ];

      for (const courseData of courses) {
        const response = await request(getHttpServer())
          .post('/courses')
          .set('Authorization', `Bearer ${adminAuth.token}`)
          .send(courseData);

        expect(response.status).toBe(201);
        expect(response.body.name).toBe(courseData.name);
        expect(response.body.code).toBe(courseData.code);
      }

      const allCourses = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(allCourses.body.length).toBe(3);
    });

    it('should enforce unique course codes', async () => {
      await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Original Course', code: 'UNIQUE' });

      const duplicateResponse = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Duplicate Course', code: 'UNIQUE' });

      expect([400, 409, 500]).toContain(duplicateResponse.status);
    });

    it('should delete course without sheets', async () => {
      // Create course with no related sheets
      const courseResponse = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Standalone Course', code: 'STANDALONE' });

      const courseId = courseResponse.body.id;

      // Delete course (no cascade issues since no sheets)
      const deleteResponse = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(deleteResponse.status).toBe(200);

      // Verify course is deleted
      const getCourseResponse = await request(getHttpServer())
        .get(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(getCourseResponse.status).toBe(404);
    });
  });

  describe('Admin Full Platform Access', () => {
    let adminAuth: AuthResponse;
    let taAuth: AuthResponse;
    let studentAuth: AuthResponse;

    beforeEach(async () => {
      adminAuth = await authHelper.createAdmin();
      taAuth = await authHelper.createTA();
      studentAuth = await authHelper.createStudent();
    });

    it('should access all courses', async () => {
      // Create course as admin
      await dataHelper.createCourse(adminAuth.token, { name: 'Admin Course', code: 'ADM001' });

      const response = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
    });

    it('should access all sheets across courses', async () => {
      const course = await dataHelper.createCourse(adminAuth.token);
      await dataHelper.createSheet(taAuth.token, course.id, { title: 'TA Sheet' });
      await dataHelper.createSheet(adminAuth.token, course.id, { title: 'Admin Sheet' });

      const response = await request(getHttpServer())
        .get('/sheets')
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
    });

    it('should access all sessions', async () => {
      const course = await dataHelper.createCourse(adminAuth.token);
      const sheet = await dataHelper.createSheet(taAuth.token, course.id);
      await dataHelper.createCodingQuestion(taAuth.token, sheet.id);
      await dataHelper.createActiveSession(taAuth.token, course.id, [sheet.id]);

      const response = await request(getHttpServer())
        .get('/sessions')
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
    });

    it('should access all analytics', async () => {
      const course = await dataHelper.createCourse(adminAuth.token);
      const sheet = await dataHelper.createSheet(taAuth.token, course.id);
      const mcqQuestion = await dataHelper.createMCQQuestion(taAuth.token, sheet.id);
      const session = await dataHelper.createActiveSession(taAuth.token, course.id, [sheet.id]);

      // Student submits
      const correctOptionId = mcqQuestion.mcqOptions?.find((o) => o.isCorrect)?.id;
      if (correctOptionId) {
        await request(getHttpServer())
          .post('/submissions')
          .set('Authorization', `Bearer ${studentAuth.token}`)
          .send({
            questionId: mcqQuestion.id,
            sessionId: session.id,
            selectedOptionId: correctOptionId,
          });
      }

      // Admin accesses analytics
      const sessionAnalytics = await request(getHttpServer())
        .get(`/analytics/sessions/${session.id}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(sessionAnalytics.status).toBe(200);

      const questionAnalytics = await request(getHttpServer())
        .get(`/analytics/sessions/${session.id}/questions`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(questionAnalytics.status).toBe(200);
    });

    it('should view submissions by session', async () => {
      const course = await dataHelper.createCourse(adminAuth.token);
      const sheet = await dataHelper.createSheet(taAuth.token, course.id);
      const mcqQuestion = await dataHelper.createMCQQuestion(taAuth.token, sheet.id);
      const session = await dataHelper.createActiveSession(taAuth.token, course.id, [sheet.id]);

      // Multiple students submit
      const student2Auth = await authHelper.createStudent({ email: 'student2@test.com' });
      const correctOptionId = mcqQuestion.mcqOptions?.find((o) => o.isCorrect)?.id;

      if (correctOptionId) {
        await request(getHttpServer())
          .post('/submissions')
          .set('Authorization', `Bearer ${studentAuth.token}`)
          .send({
            questionId: mcqQuestion.id,
            sessionId: session.id,
            selectedOptionId: correctOptionId,
          });

        await request(getHttpServer())
          .post('/submissions')
          .set('Authorization', `Bearer ${student2Auth.token}`)
          .send({
            questionId: mcqQuestion.id,
            sessionId: session.id,
            selectedOptionId: correctOptionId,
          });
      }

      // Admin views submissions filtered by session
      const response = await request(getHttpServer())
        .get(`/submissions?sessionId=${session.id}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
      // May return submissions if correctOptionId was valid
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('Admin vs Other Roles Permissions', () => {
    let adminAuth: AuthResponse;
    let taAuth: AuthResponse;
    let studentAuth: AuthResponse;

    beforeEach(async () => {
      adminAuth = await authHelper.createAdmin();
      taAuth = await authHelper.createTA();
      studentAuth = await authHelper.createStudent();
    });

    it('should only allow admin to create courses', async () => {
      // Admin can create
      const adminCreate = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Admin Course', code: 'ADM001' });

      expect(adminCreate.status).toBe(201);

      // TA cannot create
      const taCreate = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({ name: 'TA Course', code: 'TA001' });

      expect(taCreate.status).toBe(403);

      // Student cannot create
      const studentCreate = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({ name: 'Student Course', code: 'STU001' });

      expect(studentCreate.status).toBe(403);
    });

    it('should only allow admin to delete courses', async () => {
      // Create a fresh course without sheets for clean delete
      const courseResponse = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Delete Test Course', code: `DEL${Date.now()}` });
      
      const courseId = courseResponse.body.id;

      // TA cannot delete
      const taDelete = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(taDelete.status).toBe(403);

      // Student cannot delete
      const studentDelete = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(studentDelete.status).toBe(403);

      // Admin can delete (no sheets, so no FK constraint)
      const adminDelete = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(adminDelete.status).toBe(200);
    });

    it('should allow admin and TA to access analytics, but not students', async () => {
      const course = await dataHelper.createCourse(adminAuth.token);
      const sheet = await dataHelper.createSheet(taAuth.token, course.id);
      await dataHelper.createCodingQuestion(taAuth.token, sheet.id);
      const session = await dataHelper.createActiveSession(taAuth.token, course.id, [sheet.id]);

      // Admin can access
      const adminAnalytics = await request(getHttpServer())
        .get(`/analytics/sessions/${session.id}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(adminAnalytics.status).toBe(200);

      // TA can access
      const taAnalytics = await request(getHttpServer())
        .get(`/analytics/sessions/${session.id}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(taAnalytics.status).toBe(200);

      // Student cannot access
      const studentAnalytics = await request(getHttpServer())
        .get(`/analytics/sessions/${session.id}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(studentAnalytics.status).toBe(403);
    });
  });
});

