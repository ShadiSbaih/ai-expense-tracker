import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController, HealthController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { BudgetsModule } from './budgets/budgets.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { DatabaseModule } from './database/database.module.js';
import { InsightsModule } from './insights/insights.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';

function validateEnvironment(values: Record<string, unknown>): Record<string, unknown> {
  const errors: string[] = [];
  const port = values.PORT ?? '8000';
  if (!Number.isInteger(Number(port)) || Number(port) < 1 || Number(port) > 65535) {
    errors.push('PORT must be an integer from 1 to 65535');
  }
  if (typeof values.DATABASE_URL !== 'string' || !values.DATABASE_URL.trim()) {
    errors.push('DATABASE_URL is required');
  }
  if (typeof values.JWT_SECRET !== 'string' || values.JWT_SECRET.length < 32) {
    errors.push('JWT_SECRET must contain at least 32 characters');
  }
  if (errors.length) throw new Error(`Invalid environment configuration: ${errors.join('; ')}`);

  return {
    ...values,
    PORT: String(port),
    GEMINI_MODEL: values.GEMINI_MODEL || 'gemini-3.8-flash',
    FRONTEND_ORIGIN: values.FRONTEND_ORIGIN || 'http://localhost:5173',
  };
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    JwtModule.registerAsync({
      global: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
    ThrottlerModule.forRoot([{
      name: 'default',
      ttl: 60_000,
      limit: 5,
      generateKey: (_context, tracker, name) => `${name}-auth-${tracker}`,
    }]),
    DatabaseModule,
    AuthModule,
    CategoriesModule,
    TransactionsModule,
    BudgetsModule,
    DashboardModule,
    InsightsModule,
  ],
  controllers: [AppController, HealthController],
})
export class AppModule {}
