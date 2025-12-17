import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course } from './entities/course.entity';
import { User, UserRole } from '../auth/entities/user.entity';
import { CreateCourseDto } from './dto/create-course.dto';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(
    createCourseDto: CreateCourseDto,
    adminId: string,
  ): Promise<Course> {
    const admin = await this.userRepository.findOne({ where: { id: adminId } });
    if (!admin || admin.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can create courses');
    }

    // Check for duplicate course code
    const existingCourse = await this.courseRepository.findOne({
      where: { code: createCourseDto.code },
    });

    if (existingCourse) {
      throw new ConflictException('Course with this code already exists');
    }

    const course = this.courseRepository.create({
      ...createCourseDto,
      adminId,
    });

    return this.courseRepository.save(course);
  }

  async findAll(userId?: string, userRole?: UserRole): Promise<Course[]> {
    if (userRole === UserRole.STUDENT && userId) {
      // Students see only courses where they are enrolled
      const courses = await this.courseRepository
        .createQueryBuilder('course')
        .innerJoin('course.enrolledUsers', 'user', 'user.id = :userId', { userId })
        .leftJoinAndSelect('course.enrolledUsers', 'enrolledUsers')
        .leftJoinAndSelect('course.admin', 'admin')
        .getMany();
      
      console.log(`Student ${userId} found ${courses.length} enrolled courses`);
      return courses;
    }

    if (userRole === UserRole.TA && userId) {
      // TAs see only courses where they are enrolled (assigned by admin)
      const courses = await this.courseRepository
        .createQueryBuilder('course')
        .innerJoin('course.enrolledUsers', 'user', 'user.id = :userId', { userId })
        .leftJoinAndSelect('course.enrolledUsers', 'enrolledUsers')
        .leftJoinAndSelect('course.admin', 'admin')
        .getMany();
      
      console.log(`TA ${userId} found ${courses.length} enrolled courses`);
      return courses;
    }

    // Admins see all courses
    return this.courseRepository.find({
      relations: ['admin', 'enrolledUsers'],
    });
  }

  async findOne(id: string): Promise<Course> {
    const course = await this.courseRepository.findOne({
      where: { id },
      relations: ['admin', 'enrolledUsers', 'sheets', 'sessions'],
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    return course;
  }

  async getCoursesByTA(taId: string): Promise<Course[]> {
    return this.courseRepository.find({
      where: { adminId: taId },
      relations: ['enrolledUsers', 'sessions'],
    });
  }

  async getCoursesByStudent(studentId: string): Promise<Course[]> {
    return this.courseRepository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.enrolledUsers', 'user')
      .where('user.id = :studentId', { studentId })
      .getMany();
  }

  async delete(id: string, userId: string): Promise<void> {
    // Load course with relationships to enable cascade delete
    const course = await this.courseRepository.findOne({
      where: { id },
      relations: ['sheets', 'sessions'],
    });
    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user || user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can delete courses');
    }

    await this.courseRepository.remove(course);
  }

  async enrollUser(courseId: string, userId: string, requesterId: string, requesterRole: UserRole): Promise<Course> {
    const course = await this.courseRepository.findOne({
      where: { id: courseId },
      relations: ['enrolledUsers'],
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Authorization checks
    if (requesterRole === UserRole.ADMIN) {
      // Admin can assign TAs to courses
      if (user.role !== UserRole.TA) {
        throw new ForbiddenException(
          `Cannot assign user "${user.name}" (${user.email}) to course. Only users with TA role can be assigned by admins. Current role: ${user.role}`
        );
      }
    } else if (requesterRole === UserRole.TA) {
      // TA can assign students to courses they are enrolled in (assigned by admin)
      const isTAEnrolled = course.enrolledUsers.some((u) => u.id === requesterId);
      console.log(`TA enrollment check: TA ${requesterId} enrolled in course ${courseId}: ${isTAEnrolled}`);
      console.log(`Course enrolled users:`, course.enrolledUsers.map((u: any) => ({ id: u.id, name: u.name, role: u.role })));
      
      if (!isTAEnrolled) {
        throw new ForbiddenException(
          `You can only assign students to courses you are assigned to. Please contact an admin to assign you to this course.`
        );
      }
      if (user.role !== UserRole.STUDENT) {
        throw new ForbiddenException('TAs can only assign students to courses');
      }
    } else {
      throw new ForbiddenException('Only admins and TAs can enroll users');
    }

    // Check if user is already enrolled
    if (course.enrolledUsers.some((u) => u.id === userId)) {
      throw new ConflictException('User is already enrolled in this course');
    }

    course.enrolledUsers.push(user);
    return this.courseRepository.save(course);
  }

  async unenrollUser(courseId: string, userId: string, requesterId: string, requesterRole: UserRole): Promise<Course> {
    const course = await this.courseRepository.findOne({
      where: { id: courseId },
      relations: ['enrolledUsers'],
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    // Authorization checks
    if (requesterRole === UserRole.ADMIN) {
      // Admin can unenroll anyone
    } else if (requesterRole === UserRole.TA) {
      // TA can unenroll students from courses they are enrolled in (assigned by admin)
      const isTAEnrolled = course.enrolledUsers.some((u) => u.id === requesterId);
      if (!isTAEnrolled) {
        throw new ForbiddenException('You can only unenroll users from courses you are assigned to');
      }
    } else {
      throw new ForbiddenException('Only admins and TAs can unenroll users');
    }

    // Remove user from enrolled users
    course.enrolledUsers = course.enrolledUsers.filter((u) => u.id !== userId);
    return this.courseRepository.save(course);
  }
}
