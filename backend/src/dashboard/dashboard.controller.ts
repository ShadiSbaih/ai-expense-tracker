import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CategoryBreakdownResponseDto, DashboardSummaryResponseDto, MonthlyTrendResponseDto } from '../common/api-models.js';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOkResponse({ type: DashboardSummaryResponseDto })
  summary(@CurrentUserId() userId: number) { return this.dashboard.summary(userId); }

  @Get('category-breakdown')
  @ApiOkResponse({ type: [CategoryBreakdownResponseDto] })
  categoryBreakdown(@CurrentUserId() userId: number) { return this.dashboard.categoryBreakdown(userId); }

  @Get('monthly-trend')
  @ApiOkResponse({ type: [MonthlyTrendResponseDto] })
  monthlyTrend(@CurrentUserId() userId: number) { return this.dashboard.monthlyTrend(userId); }
}
