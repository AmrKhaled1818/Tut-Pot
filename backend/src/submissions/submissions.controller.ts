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
import { User, UserRole } from '../auth/entities/user.entity';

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
    // TAs and Admins should see all submissions when querying by sessionId or questionId
    // Students should only see their own submissions
    let userId: string | undefined = undefined;
    
    if (user?.role === UserRole.STUDENT && !sessionId && !questionId) {
      // Students can only see their own submissions when not filtering by session/question
      userId = user.id;
    } else if (user?.role === UserRole.STUDENT && (sessionId || questionId)) {
      // Even with sessionId/questionId, students should only see their own submissions
      userId = user.id;
    }
    // For TAs and Admins, userId remains undefined so they see all submissions
    
    console.log(`Submissions query - Role: ${user?.role}, SessionId: ${sessionId}, QuestionId: ${questionId}, Filtering by userId: ${userId || 'none (all submissions)'}`);
    
    return this.submissionsService.findAll(
      sessionId,
      questionId,
      userId,
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.submissionsService.findOne(id);
  }
}

