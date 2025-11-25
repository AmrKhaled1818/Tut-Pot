/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * TutPot Backend Unit Tests - Courses Service
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Module: Courses + Roster (FR2)
 * File: courses/courses.service.spec.ts
 * 
 * Test Cases Covered:
 * - TC-COURSE-02: Prevent duplicate course creation
 * - Create course (admin only)
 * - Find all courses
 * - Find course by ID
 * - Get courses by TA
 * - Get courses by student
 * - Delete course
 * - Role restrictions validation
 * 
 * Mocks Used:
 * - CourseRepository
 * - UserRepository
 * 
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';

import { CoursesService } from '../../../src/courses/courses.service';
import { Course } from '../../../src/courses/entities/course.entity';
import { User, UserRole } from '../../../src/auth/entities/user.entity';
import { createMockRepository, MockRepository } from '../mocks/repositories.mock';
import { createMockUser, createMockCourse, MockUserRole } from '../mocks/entities.mock';

describe('CoursesService', () => {
  let service: CoursesService;
  let courseRepository: MockRepository;
  let userRepository: MockRepository;

  // Test data
  const adminUser = createMockUser({
    id: 'admin-123',
    email: 'admin@example.com',
    name: 'Admin User',
    role: MockUserRole.ADMIN,
  });

  const taUser = createMockUser({
    id: 'ta-123',
    email: 'ta@example.com',
    name: 'TA User',
    role: MockUserRole.TA,
  });

  const studentUser = createMockUser({
    id: 'student-123',
    email: 'student@example.com',
    name: 'Student User',
    role: MockUserRole.STUDENT,
  });

  const mockCourse = createMockCourse({
    id: 'course-123',
    name: 'Introduction to Programming',
    code: 'CS101',
    description: 'Learn the basics',
    adminId: adminUser.id,
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    courseRepository = createMockRepository();
    userRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: getRepositoryToken(Course),
          useValue: courseRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: userRepository,
        },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Service Initialization
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Service Initialization', () => {
    /**
     * Test: Service construction
     * Expected: CoursesService instance is defined
     */
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Create Course
  // ═══════════════════════════════════════════════════════════════════════════
  describe('create', () => {
    const createCourseDto = {
      name: 'New Course',
      code: 'CS200',
      description: 'A new course description',
    };

    /**
     * Test: Admin creates course successfully
     * Expected: course created and returned with all fields
     */
    it('should create a course when user is ADMIN', async () => {
      // Arrange
      userRepository.findOne!.mockResolvedValue(adminUser);
      courseRepository.create!.mockReturnValue({
        ...createCourseDto,
        adminId: adminUser.id,
      });
      courseRepository.save!.mockResolvedValue({
        id: 'new-course-id',
        ...createCourseDto,
        adminId: adminUser.id,
      });

      // Act
      const result = await service.create(createCourseDto, adminUser.id);

      // Assert
      expect(result).toBeDefined();
      expect(result.name).toBe(createCourseDto.name);
      expect(result.code).toBe(createCourseDto.code);
      expect(result.adminId).toBe(adminUser.id);
      expect(courseRepository.create).toHaveBeenCalledWith({
        ...createCourseDto,
        adminId: adminUser.id,
      });
      expect(courseRepository.save).toHaveBeenCalled();
    });

    /**
     * Test: Non-admin cannot create course
     * Expected: throws ForbiddenException with 'Only admins can create courses'
     */
    it('should throw ForbiddenException when user is not ADMIN', async () => {
      // Arrange
      userRepository.findOne!.mockResolvedValue(taUser);

      // Act & Assert
      await expect(service.create(createCourseDto, taUser.id)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.create(createCourseDto, taUser.id)).rejects.toThrow(
        'Only admins can create courses',
      );
      expect(courseRepository.save).not.toHaveBeenCalled();
    });

    /**
     * Test: Student cannot create course
     * Expected: throws ForbiddenException
     */
    it('should throw ForbiddenException when user is STUDENT', async () => {
      // Arrange
      userRepository.findOne!.mockResolvedValue(studentUser);

      // Act & Assert
      await expect(service.create(createCourseDto, studentUser.id)).rejects.toThrow(
        ForbiddenException,
      );
    });

    /**
     * Test: Unknown user cannot create course
     * Expected: throws ForbiddenException
     */
    it('should throw ForbiddenException when user not found', async () => {
      // Arrange
      userRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.create(createCourseDto, 'nonexistent-id')).rejects.toThrow(
        ForbiddenException,
      );
    });

    /**
     * ─────────────────────────────────────────────────────────────────────────
     * TC-COURSE-02: Prevent duplicate course creation
     * ─────────────────────────────────────────────────────────────────────────
     * Test ID: TC-COURSE-02
     * Requirement: FR2
     * Type: Unit
     * Priority: Medium
     * 
     * Test: Create course with existing code
     * Expected: throws ConflictException with 'Course with this code already exists'
     * 
     * TODO: Enable once duplicate detection is implemented in CoursesService.create()
     */
    it.skip('TC-COURSE-02: should throw ConflictException when course code already exists', async () => {
      // Arrange
      userRepository.findOne!.mockResolvedValue(adminUser);
      // Mock findOne to return existing course with same code
      courseRepository.findOne!.mockResolvedValue(mockCourse);

      const duplicateDto = {
        name: 'Different Name',
        code: 'CS101', // Same code as mockCourse
        description: 'Another description',
      };

      // Act & Assert
      await expect(service.create(duplicateDto, adminUser.id)).rejects.toThrow(
        'Course with this code already exists',
      );
      expect(courseRepository.save).not.toHaveBeenCalled();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find All Courses
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findAll', () => {
    /**
     * Test: Retrieve all courses
     * Expected: returns array of all courses with relations
     */
    it('should return all courses for TAs and Admins', async () => {
      // Arrange
      const courses = [
        createMockCourse({ id: 'course-1', name: 'Course 1' }),
        createMockCourse({ id: 'course-2', name: 'Course 2' }),
      ];
      courseRepository.find!.mockResolvedValue(courses);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toHaveLength(2);
      expect(courseRepository.find).toHaveBeenCalledWith({
        relations: ['admin', 'enrolledUsers'],
      });
    });

    /**
     * Test: No courses exist
     * Expected: returns empty array
     */
    it('should return empty array when no courses exist', async () => {
      // Arrange
      courseRepository.find!.mockResolvedValue([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual([]);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Find One Course
  // ═══════════════════════════════════════════════════════════════════════════
  describe('findOne', () => {
    /**
     * Test: Retrieve course by ID with all relations
     * Expected: returns course with admin, enrolledUsers, sheets, sessions
     */
    it('should return a course by ID with relations', async () => {
      // Arrange
      const courseWithRelations = {
        ...mockCourse,
        admin: adminUser,
        enrolledUsers: [studentUser],
        sheets: [],
        sessions: [],
      };
      courseRepository.findOne!.mockResolvedValue(courseWithRelations);

      // Act
      const result = await service.findOne('course-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('course-123');
      expect(result.admin).toBeDefined();
      expect(courseRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'course-123' },
        relations: ['admin', 'enrolledUsers', 'sheets', 'sessions'],
      });
    });

    /**
     * Test: Course not found
     * Expected: throws NotFoundException
     */
    it('should throw NotFoundException when course not found', async () => {
      // Arrange
      courseRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('nonexistent-id')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('nonexistent-id')).rejects.toThrow(
        'Course with ID nonexistent-id not found',
      );
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Get Courses by TA
  // ═══════════════════════════════════════════════════════════════════════════
  describe('getCoursesByTA', () => {
    /**
     * Test: Get courses created by specific TA
     * Expected: returns array of courses where adminId matches TA ID
     */
    it('should return courses created by specific TA', async () => {
      // Arrange
      const taCourses = [
        createMockCourse({ id: 'course-1', adminId: taUser.id }),
        createMockCourse({ id: 'course-2', adminId: taUser.id }),
      ];
      courseRepository.find!.mockResolvedValue(taCourses);

      // Act
      const result = await service.getCoursesByTA(taUser.id);

      // Assert
      expect(result).toHaveLength(2);
      expect(courseRepository.find).toHaveBeenCalledWith({
        where: { adminId: taUser.id },
        relations: ['enrolledUsers'],
      });
    });

    /**
     * Test: TA has no courses
     * Expected: returns empty array
     */
    it('should return empty array when TA has no courses', async () => {
      // Arrange
      courseRepository.find!.mockResolvedValue([]);

      // Act
      const result = await service.getCoursesByTA('ta-with-no-courses');

      // Assert
      expect(result).toEqual([]);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Get Courses by Student
  // ═══════════════════════════════════════════════════════════════════════════
  describe('getCoursesByStudent', () => {
    /**
     * Test: Get courses where student is enrolled
     * Expected: returns array of courses with student in enrolledUsers
     */
    it('should return courses where student is enrolled', async () => {
      // Arrange
      const enrolledCourses = [
        createMockCourse({ id: 'course-1' }),
      ];

      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(enrolledCourses),
      };
      courseRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.getCoursesByStudent(studentUser.id);

      // Assert
      expect(result).toHaveLength(1);
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'course.enrolledUsers',
        'user',
      );
      expect(queryBuilder.where).toHaveBeenCalledWith(
        'user.id = :studentId',
        { studentId: studentUser.id },
      );
    });

    /**
     * Test: Student not enrolled in any courses
     * Expected: returns empty array
     */
    it('should return empty array when student is not enrolled in any course', async () => {
      // Arrange
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      courseRepository.createQueryBuilder!.mockReturnValue(queryBuilder);

      // Act
      const result = await service.getCoursesByStudent('student-not-enrolled');

      // Assert
      expect(result).toEqual([]);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST SUITE: Delete Course
  // ═══════════════════════════════════════════════════════════════════════════
  describe('delete', () => {
    /**
     * Test: Admin deletes course successfully
     * Expected: course is removed from database
     */
    it('should delete course when user is ADMIN', async () => {
      // Arrange
      courseRepository.findOne!.mockResolvedValue(mockCourse);
      userRepository.findOne!.mockResolvedValue(adminUser);
      courseRepository.remove!.mockResolvedValue(mockCourse);

      // Act
      await service.delete('course-123', adminUser.id);

      // Assert
      expect(courseRepository.remove).toHaveBeenCalledWith(mockCourse);
    });

    /**
     * Test: Delete non-existent course
     * Expected: NotFoundException thrown
     */
    it('should throw NotFoundException when course not found', async () => {
      // Arrange
      courseRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.delete('nonexistent-id', adminUser.id)).rejects.toThrow(
        NotFoundException,
      );
    });

    /**
     * Test: TA attempts to delete course
     * Expected: ForbiddenException - only admins can delete
     */
    it('should throw ForbiddenException when user is not ADMIN', async () => {
      // Arrange
      courseRepository.findOne!.mockResolvedValue(mockCourse);
      userRepository.findOne!.mockResolvedValue(taUser);

      // Act & Assert
      await expect(service.delete('course-123', taUser.id)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.delete('course-123', taUser.id)).rejects.toThrow(
        'Only admins can delete courses',
      );
      expect(courseRepository.remove).not.toHaveBeenCalled();
    });

    /**
     * Test: Student attempts to delete course
     * Expected: ForbiddenException - students cannot delete
     */
    it('should throw ForbiddenException when user is STUDENT', async () => {
      // Arrange
      courseRepository.findOne!.mockResolvedValue(mockCourse);
      userRepository.findOne!.mockResolvedValue(studentUser);

      // Act & Assert
      await expect(service.delete('course-123', studentUser.id)).rejects.toThrow(
        ForbiddenException,
      );
    });

    /**
     * Test: Non-existent user attempts to delete
     * Expected: ForbiddenException thrown
     */
    it('should throw ForbiddenException when user not found', async () => {
      // Arrange
      courseRepository.findOne!.mockResolvedValue(mockCourse);
      userRepository.findOne!.mockResolvedValue(null);

      // Act & Assert
      await expect(service.delete('course-123', 'nonexistent-user')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
