import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AiRateLimitGuard } from '../common/ai-rate-limit.guard.js';
import { InsightsController } from './insights.controller.js';
import { InsightsRepository } from './insights.repository.js';
import { InsightsService } from './insights.service.js';

@Module({
  imports: [AuthModule, AiModule],
  controllers: [InsightsController],
  providers: [InsightsRepository, InsightsService, AiRateLimitGuard],
})
export class InsightsModule {}
