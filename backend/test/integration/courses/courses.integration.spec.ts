/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable prettier/prettier */
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Repository } from 'typeorm';
import { CoursesService } from '../../../src/courses/courses.service';
import { CoursesModule } from '../../../src/courses/courses.module';
import { Course } from '../../../src/courses/entities/course.entity';
import { User, UserRole } from '../../../src/auth/entities/user.entity';
import { DatabaseHelper } from '../helpers/database.helper';
import { EntityFactory, createEntityFactory } from '../helpers/entity-factory';
import { testDataSource } from '../setup';
import { NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';

describe('CoursesService Integration Tests', () => {
  let module: TestingModule;
  let coursesService: CoursesService;
  let courseRepository: Repository<Course>;
  let userRepository: Repository<User>;
  let databaseHelper: DatabaseHelper;
  let entityFactory: EntityFactory;
  let entityManager: any;
  let adminUser: User;
  let taUser: User;
  let studentUser: User;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        TypeOrmModule.forRootAsync({
          useFactory: () => ({
            type: 'postgres',
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432', 10),
            username: process.env.DB_USERNAME || 'postgres',
            password: !process.env.DB_PASSWORD || process.env.DB_PASSWORD === '' ? undefined : process.env.DB_PASSWORD,
            database: process.env.DB_DATABASE || 'bytebattle_test',
            entities: ['src/**/*.entity.ts'],
            synchronize: true,
            logging: false,
          }),
        }),
        CoursesModule,
      ],
    }).compile();

    coursesService = module.get<CoursesService>(CoursesService);
    courseRepository = module.get<Repository<Course>>(getRepositoryToken(Course));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    databaseHelper = new DatabaseHelper(testDataSource);
    entityManager = testDataSource.manager;
    entityFactory = createEntityFactory(entityManager);
  });

  beforeEach(async () => {
    // Clean database before each test
    await databaseHelper.cleanDatabase();

    // Create test users
    adminUser = await entityFactory.createAdmin();
    taUser = await entityFactory.createTA();
    studentUser = await entityFactory.createStudent();
  });

  afterEach(async () => {
    // Cleanup is done in next beforeEach
  });

  afterAll(async () => {
    await databaseHelper.cleanDatabase();
    await module.close();
  });

  describe('create()', () => {
    it('should create course with admin user and persist to database', async () => {
      const createCourseDto = {
        name: 'Test Course',
        code: 'TEST101',
        description: 'Test Description',
      };

      const course = await coursesService.create(createCourseDto, adminUser.id);

      expect(course).toBeDefined();
      expect(course.name).toBe(createCourseDto.name);
      expect(course.code).toBe(createCourseDto.code);
      expect(course.adminId).toBe(adminUser.id);

      // Verify database persistence
      const dbCourse = await entityManager.findOne(Course, {
        where: { id: course.id },
      });
      expect(dbCourse).toBeDefined();
      expect(dbCourse.adminId).toBe(adminUser.id);
    });

    it('should throw ForbiddenException when non-admin tries to create course', async () => {
      const createCourseDto = {
        name: 'Test Course',
        code: 'TEST102',
      };

      await expect(
        coursesService.create(createCourseDto, studentUser.id),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when course code already exists', async () => {
      const createCourseDto = {
        name: 'Test Course',
        code: 'DUPLICATE',
      };

      await coursesService.create(createCourseDto, adminUser.id);

      await expect(
        coursesService.create(createCourseDto, adminUser.id),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll()', () => {
    let course1: Course;
    let course2: Course;

    beforeEach(async () => {
      course1 = await entityFactory.createCourse(adminUser.id);
      course2 = await entityFactory.createCourse(adminUser.id);
    });

    it('should return all courses for admin', async () => {
      const courses = await coursesService.findAll(adminUser.id, UserRole.ADMIN);

      expect(courses.length).toBeGreaterThanOrEqual(2);
      expect(courses.some((c) => c.id === course1.id)).toBe(true);
      expect(courses.some((c) => c.id === course2.id)).toBe(true);
    });

    it('should return all courses for TA', async () => {
      const courses = await coursesService.findAll(taUser.id, UserRole.TA);

      expect(courses.length).toBeGreaterThanOrEqual(2);
    });

    it('should return only enrolled courses for student', async () => {
      // Enroll student in course1
      course1.enrolledUsers = [studentUser];
      await entityManager.save(course1);

      const courses = await coursesService.findAll(
        studentUser.id,
        UserRole.STUDENT,
      );

      expect(courses.length).toBe(1);
      expect(courses[0].id).toBe(course1.id);
    });

    it('should return empty array for student with no enrollments', async () => {
      const courses = await coursesService.findAll(
        studentUser.id,
        UserRole.STUDENT,
      );

      expect(courses).toEqual([]);
    });
  });

  describe('findOne()', () => {
    let course: Course;

    beforeEach(async () => {
      course = await entityFactory.createCourse(adminUser.id);
    });

    it('should return course with all relations', async () => {
      const result = await coursesService.findOne(course.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(course.id);
      expect(result.name).toBe(course.name);
    });

    it('should throw NotFoundException when course does not exist', async () => {
      // Use a valid UUID format that doesn't exist in the database
      await expect(
        coursesService.findOne('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getCoursesByTA()', () => {
    it('should return courses created by specific TA', async () => {
      const course1 = await entityFactory.createCourse(taUser.id);
      const course2 = await entityFactory.createCourse(taUser.id);
      await entityFactory.createCourse(adminUser.id); // Different admin

      const courses = await coursesService.getCoursesByTA(taUser.id);

      expect(courses.length).toBe(2);
      expect(courses.some((c) => c.id === course1.id)).toBe(true);
      expect(courses.some((c) => c.id === course2.id)).toBe(true);
    });

    it('should return empty array when TA has no courses', async () => {
      const courses = await coursesService.getCoursesByTA(taUser.id);
      expect(courses).toEqual([]);
    });
  });

  describe('getCoursesByStudent()', () => {
    it('should return courses where student is enrolled', async () => {
      const course1 = await entityFactory.createCourse(adminUser.id);
      const course2 = await entityFactory.createCourse(adminUser.id);

      // Enroll student in course1
      course1.enrolledUsers = [studentUser];
      await entityManager.save(course1);

      const courses = await coursesService.getCoursesByStudent(studentUser.id);

      expect(courses.length).toBe(1);
      expect(courses[0].id).toBe(course1.id);
    });
  });

  describe('delete()', () => {
    let course: Course;

    beforeEach(async () => {
      course = await entityFactory.createCourse(adminUser.id);
    });

    it('should delete course when admin deletes it', async () => {
      await coursesService.delete(course.id, adminUser.id);

      const deletedCourse = await entityManager.findOne(Course, {
        where: { id: course.id },
      });
      expect(deletedCourse).toBeNull();
    });

    it('should throw ForbiddenException when non-admin tries to delete', async () => {
      await expect(
        coursesService.delete(course.id, studentUser.id),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when course does not exist', async () => {
      await expect(
        coursesService.delete('00000000-0000-0000-0000-000000000000', adminUser.id),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
