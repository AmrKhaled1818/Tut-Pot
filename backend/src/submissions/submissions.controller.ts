import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SubmissionsService } from './submissions.service';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../auth/entities/user.entity';

@Controller('submissions')
@UseGuards(JwtAuthGuard)
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @Post()
  async submit(
    @Body() submitDto: SubmitAnswerDto,
    @CurrentUser() user: User,
  ) {
    return this.submissionsService.submit(submitDto, user.id);
  }

  @Get()
  async findAll(
    @Query('sessionId') sessionId?: string,
    @Query('questionId') questionId?: string,
    @CurrentUser() user?: User,
  ) {
    return this.submissionsService.findAll(
      sessionId,
      questionId,
      user?.id,
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.submissionsService.findOne(id);
  }
}

