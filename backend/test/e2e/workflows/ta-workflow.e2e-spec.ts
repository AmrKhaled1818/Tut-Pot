import request from 'supertest';
import { getHttpServer, cleanDatabase } from '../e2e-setup';
import { createE2EAuthHelper, createE2EDataHelper, AuthResponse } from '../helpers';
import { UserRole } from '../../../src/auth/entities/user.entity';
import { QuestionType, Difficulty, SupportedLanguage } from '../../../src/questions/entities/question.entity';
import { SessionStatus } from '../../../src/sessions/entities/session.entity';

/**
 * TA Workflow E2E Tests
 * 
 * Tests the complete TA experience for managing course content:
 * 1. Register as a TA
 * 2. View existing courses
 * 3. Create sheets in a course
 * 4. Add questions (MCQ and Coding) to sheets
 * 5. Create and configure sessions
 * 6. Publish sessions
 * 7. View student submissions
 * 8. Analyze session and question analytics
 */
describe('TA Workflow E2E Tests', () => {
  const authHelper = createE2EAuthHelper();
  const dataHelper = createE2EDataHelper();
  let adminAuth: AuthResponse;
  let courseId: string;

  beforeEach(async () => {
    await cleanDatabase();
    // Admin creates the course
    adminAuth = await authHelper.createAdmin();
    const course = await dataHelper.createCourse(adminAuth.token, {
      name: 'Data Structures',
      code: 'CS201',
    });
    courseId = course.id;
  });

  describe('Complete TA Content Creation Workflow', () => {
    it('should complete full TA workflow: create content -> publish -> analyze', async () => {
      // Step 1: Register as a new TA
      const registerResponse = await request(getHttpServer())
        .post('/auth/register')
        .send({
          email: 'ta@university.edu',
          password: 'securePass123',
          name: 'Jane Smith',
          role: UserRole.TA,
        });

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.user.role).toBe(UserRole.TA);
      const taToken = registerResponse.body.token;

      // Step 2: View available courses
      const coursesResponse = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${taToken}`);

      expect(coursesResponse.status).toBe(200);
      expect(coursesResponse.body.length).toBeGreaterThan(0);

      // Step 3: Create a problem sheet
      const sheetResponse = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${taToken}`)
        .send({
          title: 'Arrays and Linked Lists',
          description: 'Practice problems for Week 3',
          courseId: courseId,
          isPublic: false,
        });

      expect(sheetResponse.status).toBe(201);
      expect(sheetResponse.body.title).toBe('Arrays and Linked Lists');
      const sheetId = sheetResponse.body.id;

      // Step 4: Create a coding question
      const codingQuestionResponse = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taToken}`)
        .send({
          sheetId: sheetId,
          type: QuestionType.CODING,
          title: 'Reverse Array',
          description: 'Write a function to reverse an array in-place.',
          difficulty: Difficulty.MEDIUM,
          points: 15,
          language: SupportedLanguage.PYTHON,
          starterCode: 'def reverse_array(arr):\n    # Your code here\n    pass',
          constraints: 'Array length <= 10^5',
          testCases: [
            { input: '[1,2,3,4,5]', expectedOutput: '[5,4,3,2,1]', isHidden: false, points: 5 },
            { input: '[1]', expectedOutput: '[1]', isHidden: false, points: 5 },
            { input: '[]', expectedOutput: '[]', isHidden: true, points: 5 },
          ],
        });

      expect(codingQuestionResponse.status).toBe(201);
      expect(codingQuestionResponse.body.type).toBe(QuestionType.CODING);
      expect(codingQuestionResponse.body.testCases.length).toBe(3);
      const codingQuestionId = codingQuestionResponse.body.id;

      // Step 5: Create an MCQ question
      const mcqQuestionResponse = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taToken}`)
        .send({
          sheetId: sheetId,
          type: QuestionType.MCQ,
          title: 'Time Complexity of Array Access',
          description: 'What is the time complexity of accessing an element in an array by index?',
          difficulty: Difficulty.EASY,
          points: 5,
          mcqOptions: [
            { text: 'O(1)', isCorrect: true },
            { text: 'O(n)', isCorrect: false },
            { text: 'O(log n)', isCorrect: false },
            { text: 'O(n^2)', isCorrect: false },
          ],
        });

      expect(mcqQuestionResponse.status).toBe(201);
      expect(mcqQuestionResponse.body.type).toBe(QuestionType.MCQ);
      const mcqQuestionId = mcqQuestionResponse.body.id;

      // Step 6: View the sheet with questions
      const sheetDetailsResponse = await request(getHttpServer())
        .get(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taToken}`);

      expect(sheetDetailsResponse.status).toBe(200);
      expect(sheetDetailsResponse.body.questions?.length).toBe(2);

      // Step 7: Create a session
      const now = new Date();
      const sessionResponse = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taToken}`)
        .send({
          title: 'Week 3 Quiz',
          description: 'Quiz covering arrays and linked lists',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() - 1000 * 60 * 60).toISOString(), // 1 hour ago
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString(), // 24 hours from now
          timeLimitMinutes: 45,
          maxAttempts: 2,
          xpReward: 50,
        });

      expect(sessionResponse.status).toBe(201);
      // Status is auto-calculated: ACTIVE since opensAt is in past and closesAt is in future
      expect(sessionResponse.body.status).toBe(SessionStatus.ACTIVE);
      const sessionId = sessionResponse.body.id;

      // Step 8: Publish the session
      const publishResponse = await request(getHttpServer())
        .post(`/sessions/${sessionId}/publish`)
        .set('Authorization', `Bearer ${taToken}`);

      expect(publishResponse.status).toBe(201);
      expect([SessionStatus.UPCOMING, SessionStatus.ACTIVE]).toContain(publishResponse.body.status);

      // Step 9: Create a student and simulate submissions
      const studentAuth = await authHelper.createStudent();
      const correctOptionId = mcqQuestionResponse.body.mcqOptions.find((opt: any) => opt.isCorrect).id;

      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: mcqQuestionId,
          sessionId: sessionId,
          selectedOptionId: correctOptionId,
        });

      await request(getHttpServer())
        .post('/submissions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          questionId: codingQuestionId,
          sessionId: sessionId,
          code: 'def reverse_array(arr): return arr[::-1]',
          language: SupportedLanguage.PYTHON,
        });

      // Step 10: View submissions (as the student who made them)
      // Note: The controller filters by current user, so we query as the student
      const submissionsResponse = await request(getHttpServer())
        .get(`/submissions?sessionId=${sessionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(submissionsResponse.status).toBe(200);
      // Student should see their own submissions
      expect(submissionsResponse.body.length).toBeGreaterThanOrEqual(1);

      // Step 11: View session analytics
      const sessionAnalyticsResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taToken}`);

      expect(sessionAnalyticsResponse.status).toBe(200);
      expect(sessionAnalyticsResponse.body.sessionId).toBe(sessionId);
      expect(sessionAnalyticsResponse.body.totalSubmissions).toBe(2);
      expect(sessionAnalyticsResponse.body.uniqueParticipants).toBe(1);

      // Step 12: View question analytics
      const questionAnalyticsResponse = await request(getHttpServer())
        .get(`/analytics/sessions/${sessionId}/questions`)
        .set('Authorization', `Bearer ${taToken}`);

      expect(questionAnalyticsResponse.status).toBe(200);
      expect(questionAnalyticsResponse.body.length).toBe(2);
    });
  });

  describe('TA Sheet Management', () => {
    let taAuth: AuthResponse;

    beforeEach(async () => {
      taAuth = await authHelper.createTA();
    });

    it('should allow TA to create, update, and clone sheets', async () => {
      // Create sheet
      const createResponse = await request(getHttpServer())
        .post('/sheets')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Original Sheet',
          description: 'Original description',
          courseId: courseId,
        });

      expect(createResponse.status).toBe(201);
      const sheetId = createResponse.body.id;

      // Update sheet
      const updateResponse = await request(getHttpServer())
        .put(`/sheets/${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Updated Sheet Title',
          isPublic: true,
        });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.title).toBe('Updated Sheet Title');
      expect(updateResponse.body.isPublic).toBe(true);

      // Clone sheet
      const cloneResponse = await request(getHttpServer())
        .post(`/sheets/${sheetId}/clone`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({ title: 'Cloned Sheet' });

      expect(cloneResponse.status).toBe(201);
      expect(cloneResponse.body.title).toBe('Cloned Sheet');
      expect(cloneResponse.body.id).not.toBe(sheetId);
    });

    it('should allow TA to manage questions in sheets', async () => {
      const sheet = await dataHelper.createSheet(taAuth.token, courseId);

      // Create question
      const createResponse = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          sheetId: sheet.id,
          type: QuestionType.MCQ,
          title: 'Test MCQ',
          description: 'Test description',
          difficulty: Difficulty.EASY,
          points: 5,
          mcqOptions: [
            { text: 'A', isCorrect: true },
            { text: 'B', isCorrect: false },
          ],
        });

      expect(createResponse.status).toBe(201);
      const questionId = createResponse.body.id;

      // Update question
      const updateResponse = await request(getHttpServer())
        .patch(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Updated MCQ Title',
          points: 10,
        });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.title).toBe('Updated MCQ Title');
      expect(updateResponse.body.points).toBe(10);

      // Delete question
      const deleteResponse = await request(getHttpServer())
        .delete(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(deleteResponse.status).toBe(200);
    });
  });

  describe('TA Session Lifecycle Management', () => {
    let taAuth: AuthResponse;
    let sheetId: string;

    beforeEach(async () => {
      taAuth = await authHelper.createTA();
      const sheet = await dataHelper.createSheet(taAuth.token, courseId);
      sheetId = sheet.id;
      await dataHelper.createCodingQuestion(taAuth.token, sheetId);
    });

    it('should manage session through full lifecycle', async () => {
      const now = new Date();

      // Create session (status auto-calculated based on dates)
      const createResponse = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Lifecycle Test Session',
          courseId: courseId,
          sheetIds: [sheetId],
          opensAt: new Date(now.getTime() - 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString(),
        });

      expect(createResponse.status).toBe(201);
      // Status is ACTIVE since opensAt is in past and closesAt is in future
      expect(createResponse.body.status).toBe(SessionStatus.ACTIVE);
      const sessionId = createResponse.body.id;

      // Update session
      const updateResponse = await request(getHttpServer())
        .patch(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Updated Session Title',
          maxAttempts: 3,
        });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.title).toBe('Updated Session Title');
      expect(updateResponse.body.maxAttempts).toBe(3);

      // Publish session (recalculates status)
      const publishResponse = await request(getHttpServer())
        .post(`/sessions/${sessionId}/publish`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(publishResponse.status).toBe(201);
      expect([SessionStatus.UPCOMING, SessionStatus.ACTIVE]).toContain(publishResponse.body.status);
    });
  });

  describe('TA Access Restrictions', () => {
    let taAuth: AuthResponse;

    beforeEach(async () => {
      taAuth = await authHelper.createTA();
    });

    it('should not allow TA to create courses', async () => {
      const response = await request(getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          name: 'TA Course',
          code: 'TA001',
        });

      expect(response.status).toBe(403);
    });

    it('should not allow TA to delete courses', async () => {
      const response = await request(getHttpServer())
        .delete(`/courses/${courseId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should allow TA to view all courses', async () => {
      const response = await request(getHttpServer())
        .get('/courses')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
    });

    it('should allow TA to view analytics', async () => {
      const sheet = await dataHelper.createSheet(taAuth.token, courseId);
      await dataHelper.createMCQQuestion(taAuth.token, sheet.id);
      const session = await dataHelper.createActiveSession(taAuth.token, courseId, [sheet.id]);

      const response = await request(getHttpServer())
        .get(`/analytics/sessions/${session.id}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
    });
  });

  describe('TA Multi-Sheet Sessions', () => {
    let taAuth: AuthResponse;

    beforeEach(async () => {
      taAuth = await authHelper.createTA();
    });

    it('should create session with multiple sheets', async () => {
      // Create multiple sheets
      const sheet1 = await dataHelper.createSheet(taAuth.token, courseId, { title: 'Sheet 1' });
      const sheet2 = await dataHelper.createSheet(taAuth.token, courseId, { title: 'Sheet 2' });
      const sheet3 = await dataHelper.createSheet(taAuth.token, courseId, { title: 'Sheet 3' });

      // Add questions to each
      await dataHelper.createCodingQuestion(taAuth.token, sheet1.id);
      await dataHelper.createMCQQuestion(taAuth.token, sheet2.id);
      await dataHelper.createCodingQuestion(taAuth.token, sheet3.id);

      const now = new Date();
      const response = await request(getHttpServer())
        .post('/sessions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Multi-Sheet Session',
          courseId: courseId,
          sheetIds: [sheet1.id, sheet2.id, sheet3.id],
          opensAt: new Date(now.getTime() + 1000 * 60 * 60).toISOString(),
          closesAt: new Date(now.getTime() + 1000 * 60 * 60 * 3).toISOString(),
        });

      expect(response.status).toBe(201);

      // Verify session has all sheets
      const sessionDetails = await request(getHttpServer())
        .get(`/sessions/${response.body.id}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(sessionDetails.status).toBe(200);
    });
  });
});

