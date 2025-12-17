import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../auth/entities/user.entity';

@Controller('sessions')
@UseGuards(JwtAuthGuard)
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  async findAll(@Query('courseId') courseId?: string) {
    return this.sessionsService.findAll(courseId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.sessionsService.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.TA)
  async create(@Body() createSessionDto: CreateSessionDto) {
    return this.sessionsService.create(createSessionDto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TA)
  async update(
    @Param('id') id: string,
    @Body() updateDto: Partial<CreateSessionDto>,
  ) {
    return this.sessionsService.update(id, updateDto);
  }

  @Post(':id/publish')
  @UseGuards(RolesGuard)
  @Roles(UserRole.TA)
  async publish(@Param('id') id: string) {
    return this.sessionsService.publish(id);
  }

  @Post(':id/join')
  async joinSession(
    @Param('id') id: string,
    @Body() body: { passcode: string },
  ) {
    return this.sessionsService.joinSession(id, body.passcode);
  }
}

