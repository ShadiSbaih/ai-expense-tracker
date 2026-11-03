import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AiRateLimitGuard } from '../common/ai-rate-limit.guard.js';
import { BudgetsController } from './budgets.controller.js';
import { BudgetsRepository } from './budgets.repository.js';
import { BudgetsService } from './budgets.service.js';

@Module({
  imports: [AuthModule, AiModule],
  controllers: [BudgetsController],
  providers: [BudgetsRepository, BudgetsService, AiRateLimitGuard],
})
export class BudgetsModule {}
