import request from 'supertest';
import { getHttpServer, cleanDatabase } from './e2e-setup';
import { createE2EAuthHelper, createE2EDataHelper, AuthResponse } from './helpers';

describe('Sheets E2E Tests', () => {
  const authHelper = createE2EAuthHelper();
  const dataHelper = createE2EDataHelper();
  let adminAuth: AuthResponse;
  let taAuth: AuthResponse;
  let studentAuth: AuthResponse;
  let courseId: string;

  beforeEach(async () => {
    await cleanDatabase();
    // Create users with different roles
    adminAuth = await authHelper.createAdmin();
    taAuth = await authHelper.createTA();
    studentAuth = await authHelper.createStudent();

    // Create a course for sheets
    const course = await dataHelper.createCourse(adminAuth.token);
    courseId = course.id;
  });

  describe('POST /sheets', () => {
    it('should create a sheet as TA', async () => {
      const sheetData = {
        title: 'Week 1 Problems',
        description: 'Basic programming exercises',
        courseId: courseId,
        isPublic: false,
      };

      const response = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send(sheetData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe(sheetData.title);
      expect(response.body.description).toBe(sheetData.description);
      expect(response.body.courseId).toBe(courseId);
      expect(response.body.isPublic).toBe(false);
    });

    it('should create a sheet as admin', async () => {
      const sheetData = {
        title: 'Admin Sheet',
        courseId: courseId,
      };

      const response = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send(sheetData);

      expect(response.status).toBe(201);
      expect(response.body.title).toBe(sheetData.title);
    });

    it('should return 403 when student tries to create sheet', async () => {
      const response = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          title: 'Student Sheet',
          courseId: courseId,
        });

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .post('/sheets')
        .send({
          title: 'Unauth Sheet',
          courseId: courseId,
        });

      expect(response.status).toBe(401);
    });

    it('should return 400 for missing title', async () => {
      const response = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          courseId: courseId,
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing courseId', async () => {
      const response = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Test Sheet',
        });

      expect(response.status).toBe(400);
    });

    it('should create a public sheet', async () => {
      const response = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Public Sheet',
          courseId: courseId,
          isPublic: true,
        });

      expect(response.status).toBe(201);
      expect(response.body.isPublic).toBe(true);
    });
  });

  describe('GET /sheets', () => {
    beforeEach(async () => {
      // Create some sheets
      await dataHelper.createSheet(taAuth.token, courseId, { title: 'Sheet 1' });
      await dataHelper.createSheet(taAuth.token, courseId, { title: 'Sheet 2' });
    });

    it('should return all sheets', async () => {
      const response = await request(getHttpServer())
        .get('/sheets')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
    });

    it('should filter sheets by courseId', async () => {
      // Create another course with a sheet
      const course2 = await dataHelper.createCourse(adminAuth.token, { code: 'C002' });
      await dataHelper.createSheet(taAuth.token, course2.id, { title: 'Other Course Sheet' });

      const response = await request(getHttpServer())
        .get(`/sheets?courseId=${courseId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
      response.body.forEach((sheet: any) => {
        expect(sheet.courseId).toBe(courseId);
      });
    });

    it('should return sheets for student', async () => {
      const response = await request(getHttpServer())
        .get('/sheets')
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get('/sheets');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /sheets/:id', () => {
    let sheetId: string;

    beforeEach(async () => {
      const sheet = await dataHelper.createSheet(taAuth.token, courseId, {
        title: 'Test Sheet',
        description: 'Test Description',
      });
      sheetId = sheet.id;
    });

    it('should return a single sheet by ID', async () => {
      const response = await request(getHttpServer())
        .get(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(sheetId);
      expect(response.body.title).toBe('Test Sheet');
    });

    it('should return sheet with questions', async () => {
      // Create a question in the sheet
      await dataHelper.createCodingQuestion(taAuth.token, sheetId);

      const response = await request(getHttpServer())
        .get(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('questions');
    });

    it('should return 404 for non-existent sheet', async () => {
      const response = await request(getHttpServer())
        .get('/sheets/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(404);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get(`/sheets/${sheetId}`);

      expect(response.status).toBe(401);
    });
  });

  describe('PUT /sheets/:id', () => {
    let sheetId: string;

    beforeEach(async () => {
      const sheet = await dataHelper.createSheet(taAuth.token, courseId, {
        title: 'Original Title',
      });
      sheetId = sheet.id;
    });

    it('should update a sheet as TA', async () => {
      const response = await request(getHttpServer())
        .put(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Updated Title',
          description: 'Updated Description',
        });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated Title');
      expect(response.body.description).toBe('Updated Description');
    });

    it('should update a sheet as admin', async () => {
      const response = await request(getHttpServer())
        .put(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({
          title: 'Admin Updated Title',
        });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Admin Updated Title');
    });

    it('should return 403 when student tries to update', async () => {
      const response = await request(getHttpServer())
        .put(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          title: 'Student Update',
        });

      expect(response.status).toBe(403);
    });

    it('should update isPublic flag', async () => {
      const response = await request(getHttpServer())
        .put(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          isPublic: true,
        });

      expect(response.status).toBe(200);
      expect(response.body.isPublic).toBe(true);
    });

    it('should return 404 for non-existent sheet', async () => {
      const response = await request(getHttpServer())
        .put('/sheets/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Update Non-Existent',
        });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /sheets/:id', () => {
    let sheetId: string;

    beforeEach(async () => {
      const sheet = await dataHelper.createSheet(taAuth.token, courseId, {
        title: 'Sheet to Delete',
      });
      sheetId = sheet.id;
    });

    it('should delete a sheet as TA', async () => {
      const response = await request(getHttpServer())
        .delete(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);

      // Verify deletion
      const getResponse = await request(getHttpServer())
        .get(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(getResponse.status).toBe(404);
    });

    it('should delete a sheet as admin', async () => {
      const response = await request(getHttpServer())
        .delete(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
    });

    it('should return 403 when student tries to delete', async () => {
      const response = await request(getHttpServer())
        .delete(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .delete(`/sheets/${sheetId}`);

      expect(response.status).toBe(401);
    });

    it('should return error when deleting sheet with questions (no cascade)', async () => {
      // Create a question in the sheet
      const question = await dataHelper.createCodingQuestion(taAuth.token, sheetId);

      // Try to delete the sheet - should fail due to FK constraint
      const deleteResponse = await request(getHttpServer())
        .delete(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      // Expect 500 error due to FK constraint violation (no cascade configured)
      expect(deleteResponse.status).toBe(500);

      // Verify question still exists
      const getQuestionResponse = await request(getHttpServer())
        .get(`/questions/${question.id}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(getQuestionResponse.status).toBe(200);
    });
  });

  describe('POST /sheets/:id/clone', () => {
    let sheetId: string;

    beforeEach(async () => {
      const sheet = await dataHelper.createSheet(taAuth.token, courseId, {
        title: 'Original Sheet',
        description: 'Original Description',
      });
      sheetId = sheet.id;

      // Add questions to the sheet
      await dataHelper.createCodingQuestion(taAuth.token, sheetId, {
        title: 'Question 1',
      });
      await dataHelper.createMCQQuestion(taAuth.token, sheetId, {
        title: 'Question 2',
      });
    });

    it('should clone a sheet with default title', async () => {
      const response = await request(getHttpServer())
        .post(`/sheets/${sheetId}/clone`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({});

      expect(response.status).toBe(201);
      expect(response.body.id).not.toBe(sheetId);
      expect(response.body.title).toContain('Copy');
    });

    it('should clone a sheet with custom title', async () => {
      const response = await request(getHttpServer())
        .post(`/sheets/${sheetId}/clone`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({ title: 'Cloned Sheet' });

      expect(response.status).toBe(201);
      expect(response.body.title).toBe('Cloned Sheet');
    });

    it('should clone a sheet as admin', async () => {
      const response = await request(getHttpServer())
        .post(`/sheets/${sheetId}/clone`)
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ title: 'Admin Clone' });

      expect(response.status).toBe(201);
    });

    it('should return 403 when student tries to clone', async () => {
      const response = await request(getHttpServer())
        .post(`/sheets/${sheetId}/clone`)
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({});

      expect(response.status).toBe(403);
    });

    it('should return 404 for non-existent sheet', async () => {
      const response = await request(getHttpServer())
        .post('/sheets/00000000-0000-0000-0000-000000000000/clone')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({});

      expect(response.status).toBe(404);
    });

    it('should clone sheet with questions', async () => {
      const response = await request(getHttpServer())
        .post(`/sheets/${sheetId}/clone`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({ title: 'Cloned with Questions' });

      expect(response.status).toBe(201);
      const clonedSheetId = response.body.id;

      // Get the cloned sheet
      const getResponse = await request(getHttpServer())
        .get(`/sheets/${clonedSheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(getResponse.status).toBe(200);
      expect(getResponse.body).toHaveProperty('questions');
    });
  });
});

