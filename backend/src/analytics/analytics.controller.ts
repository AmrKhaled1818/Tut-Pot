import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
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

  @Get('sessions/:sessionId/participation')
  async getParticipationData(
    @Param('sessionId') sessionId: string,
    @Query('days') days?: number,
  ) {
    return this.analyticsService.getParticipationData(
      sessionId,
      days ? parseInt(days.toString()) : 7,
    );
  }

  @Get('sessions/:sessionId/time-to-solve')
  async getTimeToSolveData(@Param('sessionId') sessionId: string) {
    return this.analyticsService.getTimeToSolveData(sessionId);
  }

  @Get('sessions/:sessionId/top-students')
  async getTopStudents(
    @Param('sessionId') sessionId: string,
    @Query('limit') limit?: number,
  ) {
    return this.analyticsService.getTopStudents(
      sessionId,
      limit ? parseInt(limit.toString()) : 10,
    );
  }

  @Get('sessions/:sessionId/heatmap')
  async getSubmissionHeatmap(@Param('sessionId') sessionId: string) {
    return this.analyticsService.getSubmissionHeatmap(sessionId);
  }
}

