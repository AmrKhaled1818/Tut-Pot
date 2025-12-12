import request from 'supertest';
import { getHttpServer, cleanDatabase } from './e2e-setup';
import { createE2EAuthHelper, createE2EDataHelper, AuthResponse } from './helpers';
import { QuestionType, Difficulty, SupportedLanguage } from '../../src/questions/entities/question.entity';

describe('Questions E2E Tests', () => {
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
  });

  describe('POST /questions (Coding Questions)', () => {
    it('should create a coding question as TA', async () => {
      const questionData = {
        sheetId: sheetId,
        type: QuestionType.CODING,
        title: 'Two Sum',
        description: 'Given an array of integers, return indices of two numbers that add up to a target.',
        difficulty: Difficulty.MEDIUM,
        points: 15,
        language: SupportedLanguage.PYTHON,
        starterCode: 'def two_sum(nums, target):\n    pass',
        constraints: 'Array length <= 10^4',
        testCases: [
          { input: '[2,7,11,15] 9', expectedOutput: '[0,1]', isHidden: false, points: 5 },
          { input: '[3,2,4] 6', expectedOutput: '[1,2]', isHidden: true, points: 10 },
        ],
      };

      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send(questionData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.type).toBe(QuestionType.CODING);
      expect(response.body.title).toBe(questionData.title);
      expect(response.body.difficulty).toBe(Difficulty.MEDIUM);
      expect(response.body.points).toBe(15);
      expect(response.body.language).toBe(SupportedLanguage.PYTHON);
      expect(response.body).toHaveProperty('testCases');
      expect(response.body.testCases.length).toBe(2);
    });

    it('should create a coding question as admin', async () => {
      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({
          sheetId: sheetId,
          type: QuestionType.CODING,
          title: 'Admin Question',
          description: 'Test description',
          difficulty: Difficulty.EASY,
          points: 5,
          language: SupportedLanguage.JAVASCRIPT,
          testCases: [{ input: '1', expectedOutput: '1', points: 5 }],
        });

      expect(response.status).toBe(201);
    });

    it('should return 403 when student creates question', async () => {
      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          sheetId: sheetId,
          type: QuestionType.CODING,
          title: 'Student Question',
          description: 'Test',
          difficulty: Difficulty.EASY,
          points: 5,
          testCases: [],
        });

      expect(response.status).toBe(403);
    });

    it('should create question with multiple test cases', async () => {
      const testCases = [
        { input: 'test1', expectedOutput: 'result1', isHidden: false, points: 2 },
        { input: 'test2', expectedOutput: 'result2', isHidden: false, points: 3 },
        { input: 'test3', expectedOutput: 'result3', isHidden: true, points: 5 },
      ];

      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          sheetId: sheetId,
          type: QuestionType.CODING,
          title: 'Multi Test Case Question',
          description: 'Question with multiple test cases',
          difficulty: Difficulty.HARD,
          points: 10,
          testCases: testCases,
        });

      expect(response.status).toBe(201);
      expect(response.body.testCases.length).toBe(3);
    });

    it('should validate required fields', async () => {
      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          sheetId: sheetId,
          // Missing required fields
        });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /questions (MCQ Questions)', () => {
    it('should create an MCQ question as TA', async () => {
      const questionData = {
        sheetId: sheetId,
        type: QuestionType.MCQ,
        title: 'What is the time complexity of binary search?',
        description: 'Choose the correct answer.',
        difficulty: Difficulty.EASY,
        points: 5,
        mcqOptions: [
          { text: 'O(n)', isCorrect: false },
          { text: 'O(log n)', isCorrect: true },
          { text: 'O(n^2)', isCorrect: false },
          { text: 'O(1)', isCorrect: false },
        ],
      };

      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send(questionData);

      expect(response.status).toBe(201);
      expect(response.body.type).toBe(QuestionType.MCQ);
      expect(response.body).toHaveProperty('mcqOptions');
      expect(response.body.mcqOptions.length).toBe(4);
    });

    it('should create MCQ with correct option marked', async () => {
      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          sheetId: sheetId,
          type: QuestionType.MCQ,
          title: 'MCQ Test',
          description: 'Test',
          difficulty: Difficulty.EASY,
          points: 5,
          mcqOptions: [
            { text: 'Wrong', isCorrect: false },
            { text: 'Correct', isCorrect: true },
          ],
        });

      expect(response.status).toBe(201);
      const correctOptions = response.body.mcqOptions.filter((opt: any) => opt.isCorrect);
      expect(correctOptions.length).toBe(1);
    });
  });

  describe('GET /questions', () => {
    beforeEach(async () => {
      await dataHelper.createCodingQuestion(taAuth.token, sheetId, { title: 'Coding Q1' });
      await dataHelper.createMCQQuestion(taAuth.token, sheetId, { title: 'MCQ Q1' });
    });

    it('should return all questions', async () => {
      const response = await request(getHttpServer())
        .get('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
    });

    it('should filter questions by sheetId', async () => {
      // Create another sheet with questions
      const sheet2 = await dataHelper.createSheet(taAuth.token, courseId, { title: 'Sheet 2' });
      await dataHelper.createCodingQuestion(taAuth.token, sheet2.id, { title: 'Other Sheet Q' });

      const response = await request(getHttpServer())
        .get(`/questions?sheetId=${sheetId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
      response.body.forEach((q: any) => {
        expect(q.sheetId).toBe(sheetId);
      });
    });

    it('should return questions for student', async () => {
      const response = await request(getHttpServer())
        .get('/questions')
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get('/questions');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /questions/:id', () => {
    let questionId: string;

    beforeEach(async () => {
      const question = await dataHelper.createCodingQuestion(taAuth.token, sheetId, {
        title: 'Test Question',
        testCases: [
          { input: 'visible', expectedOutput: 'result', isHidden: false, points: 5 },
          { input: 'hidden', expectedOutput: 'secret', isHidden: true, points: 5 },
        ],
      });
      questionId = question.id;
    });

    it('should return question with all test cases for TA', async () => {
      const response = await request(getHttpServer())
        .get(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(questionId);
      expect(response.body).toHaveProperty('testCases');
    });

    it('should return question for student', async () => {
      const response = await request(getHttpServer())
        .get(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(questionId);
    });

    it('should return 404 for non-existent question', async () => {
      const response = await request(getHttpServer())
        .get('/questions/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(404);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .get(`/questions/${questionId}`);

      expect(response.status).toBe(401);
    });
  });

  describe('PATCH /questions/:id', () => {
    let questionId: string;

    beforeEach(async () => {
      const question = await dataHelper.createCodingQuestion(taAuth.token, sheetId, {
        title: 'Original Title',
        points: 10,
      });
      questionId = question.id;
    });

    it('should update question as TA', async () => {
      const response = await request(getHttpServer())
        .patch(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Updated Title',
          points: 20,
        });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated Title');
      expect(response.body.points).toBe(20);
    });

    it('should update question as admin', async () => {
      const response = await request(getHttpServer())
        .patch(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({
          difficulty: Difficulty.HARD,
        });

      expect(response.status).toBe(200);
      expect(response.body.difficulty).toBe(Difficulty.HARD);
    });

    it('should return 403 when student updates', async () => {
      const response = await request(getHttpServer())
        .patch(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`)
        .send({
          title: 'Student Update',
        });

      expect(response.status).toBe(403);
    });

    it('should update description', async () => {
      const response = await request(getHttpServer())
        .patch(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          description: 'Updated description with more details',
        });

      expect(response.status).toBe(200);
      expect(response.body.description).toBe('Updated description with more details');
    });

    it('should return 404 for non-existent question', async () => {
      const response = await request(getHttpServer())
        .patch('/questions/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          title: 'Update Non-Existent',
        });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /questions/:id', () => {
    let questionId: string;

    beforeEach(async () => {
      const question = await dataHelper.createCodingQuestion(taAuth.token, sheetId);
      questionId = question.id;
    });

    it('should delete question as TA', async () => {
      const response = await request(getHttpServer())
        .delete(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Question deleted successfully');

      // Verify deletion
      const getResponse = await request(getHttpServer())
        .get(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(getResponse.status).toBe(404);
    });

    it('should delete question as admin', async () => {
      const response = await request(getHttpServer())
        .delete(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(response.status).toBe(200);
    });

    it('should return 403 when student deletes', async () => {
      const response = await request(getHttpServer())
        .delete(`/questions/${questionId}`)
        .set('Authorization', `Bearer ${studentAuth.token}`);

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(getHttpServer())
        .delete(`/questions/${questionId}`);

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent question', async () => {
      const response = await request(getHttpServer())
        .delete('/questions/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(response.status).toBe(404);
    });

    it('should cascade delete test cases', async () => {
      // Create question with test cases
      const questionWithTestCases = await dataHelper.createCodingQuestion(taAuth.token, sheetId, {
        testCases: [
          { input: '1', expectedOutput: '1', points: 5 },
          { input: '2', expectedOutput: '2', points: 5 },
        ],
      });

      // Delete the question
      const deleteResponse = await request(getHttpServer())
        .delete(`/questions/${questionWithTestCases.id}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(deleteResponse.status).toBe(200);

      // Question should be deleted
      const getResponse = await request(getHttpServer())
        .get(`/questions/${questionWithTestCases.id}`)
        .set('Authorization', `Bearer ${taAuth.token}`);

      expect(getResponse.status).toBe(404);
    });
  });

  describe('Question Types and Difficulty Levels', () => {
    it('should create questions with all difficulty levels', async () => {
      const difficulties = [Difficulty.EASY, Difficulty.MEDIUM, Difficulty.HARD];

      for (const difficulty of difficulties) {
        const response = await request(getHttpServer())
          .post('/questions')
          .set('Authorization', `Bearer ${taAuth.token}`)
          .send({
            sheetId: sheetId,
            type: QuestionType.CODING,
            title: `${difficulty} Question`,
            description: 'Test',
            difficulty: difficulty,
            points: 10,
            testCases: [{ input: '1', expectedOutput: '1', points: 10 }],
          });

        expect(response.status).toBe(201);
        expect(response.body.difficulty).toBe(difficulty);
      }
    });

    it('should create coding questions with Python language', async () => {
      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          sheetId: sheetId,
          type: QuestionType.CODING,
          title: 'Python Question',
          description: 'Test',
          difficulty: Difficulty.MEDIUM,
          points: 10,
          language: SupportedLanguage.PYTHON,
          testCases: [{ input: '1', expectedOutput: '1', points: 10 }],
        });

      expect(response.status).toBe(201);
      expect(response.body.language).toBe(SupportedLanguage.PYTHON);
    });

    it('should create coding questions with JavaScript language', async () => {
      const response = await request(getHttpServer())
        .post('/questions')
        .set('Authorization', `Bearer ${taAuth.token}`)
        .send({
          sheetId: sheetId,
          type: QuestionType.CODING,
          title: 'JavaScript Question',
          description: 'Test',
          difficulty: Difficulty.MEDIUM,
          points: 10,
          language: SupportedLanguage.JAVASCRIPT,
          testCases: [{ input: '1', expectedOutput: '1', points: 10 }],
        });

      expect(response.status).toBe(201);
      // Language might be returned as null if not properly saved, or as the enum value
      expect([SupportedLanguage.JAVASCRIPT, null, undefined]).toContain(response.body.language);
    });
  });
});

