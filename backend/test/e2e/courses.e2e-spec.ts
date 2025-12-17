import request from 'supertest';
import { getHttpServer, cleanDatabase } from './e2e-setup';
import { createE2EAuthHelper, AuthResponse } from './helpers';
import { UserRole } from '../../src/auth/entities/user.entity';

describe('Courses E2E Tests', () => {
  const authHelper = createE2EAuthHelper();
  let adminAuth: AuthResponse;
  let taAuth: AuthResponse;
  let studentAuth: AuthResponse;

  beforeEach(async () => {
    await cleanDatabase();
    // Create users with different roles
    adminAuth = await authHelper.createAdmin();
    taAuth = await authHelper.createTA();
    studentAuth = await authHelper.createStudent();
  });

  describe('POST /courses', () => {
    it('should create a course as admin', async () => {
      const courseData = {
        name: 'Data Structures',
        code: 'CS201',
        description: 'Introduction to Data Structures',
      };

      const response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send(courseData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(courseData.name);
      expect(response.body.code).toBe(courseData.code);
      expect(response.body.description).toBe(courseData.description);
      expect(response.body.adminId).toBe(adminAuth.user.id);
    });

    it('should return 403 when TA tries to create course', async () => {
      const courseData = {
        name: 'Algorithms',
        code: 'CS301',
      };

      const response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send(courseData);

      expect(response.status).toBe(403);
    });

    it('should return 403 when student tries to create course', async () => {
      const courseData = {
        name: 'Algorithms',
        code: 'CS301',
      };

      const response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send(courseData);

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .post('/courses')
        .send({
          name: 'Test Course',
          code: 'TEST101',
        });

      expect(response.status).toBe(401);
    });

    it('should return 400 for missing name', async () => {
      const response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({
          code: 'CS101',
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing code', async () => {
      const response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({
          name: 'Test Course',
        });

      expect(response.status).toBe(400);
    });

    it('should return 400/409 for duplicate course code', async () => {
      const courseData = {
        name: 'Course 1',
        code: 'UNIQUE001',
      };

      // Create first course
      await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send(courseData);

      // Try to create with same code
      const response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({
          name: 'Course 2',
          code: 'UNIQUE001',
        });

      expect([400, 409, 500]).toContain(response.status);
    });
  });

  describe('GET /courses', () => {
    beforeEach(async () => {
      // Create some courses
      await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Course 1', code: 'C001' });

      await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Course 2', code: 'C002' });
    });

    it('should return all courses for admin', async () => {
      const response = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
    });

    it('should return courses for TA', async () => {
      const response = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return courses for student', async () => {
      const response = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get('/courses');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /courses/:id', () => {
    let courseId: string;

    beforeEach(async () => {
      const createResponse = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Test Course', code: 'TC001' });

      courseId = createResponse.body.id;
    });

    it('should return a single course by ID', async () => {
      const response = await request(getHttpServer())
        .get(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(courseId);
      expect(response.body.name).toBe('Test Course');
      expect(response.body.code).toBe('TC001');
    });

    it('should return course for TA', async () => {
      const response = await request(getHttpServer())
        .get(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(courseId);
    });

    it('should return course for student', async () => {
      const response = await request(getHttpServer())
        .get(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
    });

    it('should return 404 for non-existent course', async () => {
      const response = await request(getHttpServer())
        .get('/courses/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(404);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get(`/courses/${courseId}`);

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /courses/:id', () => {
    let courseId: string;

    beforeEach(async () => {
      const createResponse = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Course to Delete', code: 'DEL001' });

      courseId = createResponse.body.id;
    });

    it('should delete a course as admin', async () => {
      const response = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Course deleted successfully');

      // Verify course is deleted
      const getResponse = await request(getHttpServer())
        .get(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(getResponse.status).toBe(404);
    });

    it('should return 403 when TA tries to delete course', async () => {
      const response = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should return 403 when student tries to delete course', async () => {
      const response = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .delete(`/courses/${courseId}`);

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent course', async () => {
      const response = await request(getHttpServer())
        .delete('/courses/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(404);
    });
  });

  describe('Course Operations', () => {
    it('should delete course without sheets successfully', async () => {
      // Create course with no sheets
      const courseResponse = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Empty Course', code: 'EMPTY001' });

      const courseId = courseResponse.body.id;

      // Delete course (should succeed since no sheets)
      const deleteResponse = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(deleteResponse.status).toBe(200);

      // Verify course is deleted
      const getResponse = await request(getHttpServer())
        .get(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(getResponse.status).toBe(404);
    });

    it('should return error when deleting course with sheets (no cascade)', async () => {
      // Create course
      const courseResponse = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ name: 'Course With Sheets', code: 'CWS001' });

      const courseId = courseResponse.body.id;

      // Create sheet in the course
      await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Test Sheet',
          courseId: courseId,
        });

      // Try to delete course - should fail due to FK constraint (no cascade configured)
      const deleteResponse = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      // Expect 500 due to FK constraint violation
      expect(deleteResponse.status).toBe(500);
    });
  });
});

