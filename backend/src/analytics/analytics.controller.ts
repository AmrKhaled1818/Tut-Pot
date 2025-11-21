import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { SessionAnalyticsDto, QuestionAnalyticsDto } from './dto/analytics-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../auth/entities/user.entity';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.TA)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('sessions/:sessionId')
  async getSessionAnalytics(
    @Param('sessionId') sessionId: string,
  ): Promise<SessionAnalyticsDto> {
    return this.analyticsService.getSessionAnalytics(sessionId);
  }

  @Get('sessions/:sessionId/questions')
  async getQuestionAnalytics(
    @Param('sessionId') sessionId: string,
  ): Promise<QuestionAnalyticsDto[]> {
    return this.analyticsService.getQuestionAnalytics(sessionId);
  }
}

