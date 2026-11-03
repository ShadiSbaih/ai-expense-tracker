import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { InsightResponseDto } from '../common/api-models.js';
import { AiRateLimitGuard } from '../common/ai-rate-limit.guard.js';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { GenerateInsightDto } from './dto/generate-insight.dto.js';
import { InsightsService } from './insights.service.js';

@ApiTags('insights')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('insights')
export class InsightsController {
  constructor(private readonly insights: InsightsService) {}

  @Get()
  @ApiOkResponse({ type: [InsightResponseDto] })
  list(@CurrentUserId() userId: number) { return this.insights.list(userId); }

  @Post('generate')
  @ApiBody({ type: GenerateInsightDto })
  @ApiCreatedResponse({ type: InsightResponseDto })
  @UseGuards(AiRateLimitGuard)
  generate(@CurrentUserId() userId: number, @Body() body: GenerateInsightDto) { return this.insights.generate(userId, body); }
}
