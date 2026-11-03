import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AiRateLimitGuard } from '../common/ai-rate-limit.guard.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsRepository } from './transactions.repository.js';
import { TransactionsService } from './transactions.service.js';

@Module({
  imports: [AuthModule, AiModule],
  controllers: [TransactionsController],
  providers: [TransactionsRepository, TransactionsService, AiRateLimitGuard],
})
export class TransactionsModule {}
