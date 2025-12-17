import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { EnrollUserDto } from './dto/enroll-user.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User, UserRole } from '../auth/entities/user.entity';

@Controller('courses')
@UseGuards(JwtAuthGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  async findAll(@CurrentUser() user: User) {
    console.log(`Courses request from user: ${user.id}, role: ${user.role}`);
    const courses = await this.coursesService.findAll(user.id, user.role);
    console.log(`Returning ${courses.length} courses for ${user.role}`);
    return courses;
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.coursesService.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async create(
    @Body() createCourseDto: CreateCourseDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.create(createCourseDto, user.id);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async delete(@Param('id') id: string, @CurrentUser() user: User) {
    await this.coursesService.delete(id, user.id);
    return { message: 'Course deleted successfully' };
  }

  @Post(':id/enroll')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TA)
  async enrollUser(
    @Param('id') courseId: string,
    @Body() enrollDto: EnrollUserDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.enrollUser(
      courseId,
      enrollDto.userId,
      user.id,
      user.role,
    );
  }

  @Post(':id/unenroll')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TA)
  async unenrollUser(
    @Param('id') courseId: string,
    @Body() enrollDto: EnrollUserDto,
    @CurrentUser() user: User,
  ) {
    return this.coursesService.unenrollUser(
      courseId,
      enrollDto.userId,
      user.id,
      user.role,
    );
  }
}

