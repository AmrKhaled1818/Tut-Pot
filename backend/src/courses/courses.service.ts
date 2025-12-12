/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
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
    // if (userRole === UserRole.STUDENT && userId) {
    //   // Return courses where student is enrolled
    //   return this.courseRepository
    //     .createQueryBuilder('course')
    //     .leftJoinAndSelect('course.enrolledUsers', 'user')
    //     .leftJoinAndSelect('course.admin', 'admin')
    //     .where('user.id = :userId', { userId })
    //     .getMany();
    // }

    // TAs and Admins see all courses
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
      relations: ['enrolledUsers'],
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
}
