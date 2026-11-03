import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { ApiExceptionFilter } from '../src/common/api-exception.filter.js';
import { AuthService } from '../src/auth/auth.service.js';
import { CategoriesService } from '../src/categories/categories.service.js';
import { TransactionsService } from '../src/transactions/transactions.service.js';
import { BudgetsService } from '../src/budgets/budgets.service.js';
import { DashboardService } from '../src/dashboard/dashboard.service.js';
import { InsightsService } from '../src/insights/insights.service.js';
import { GeminiService } from '../src/ai/gemini.service.js';

describe('Expense Tracker API', () => {
  let app: INestApplication;
  let token: string;
  const user = { id: 42, name: 'Taylor', email: 'taylor@example.com', currency: 'USD' };
  const category = {
    id: 4, user_id: 42, name: 'Food & Dining', type: 'expense', icon: 'utensils',
    color: '#F59E0B', is_default: true,
  };
  const transaction = {
    id: 12, user_id: 42, category_id: 4, amount: '8.90', type: 'expense',
    description: 'Lunch', notes: null, transaction_date: '2026-11-03',
    category_name: 'Food & Dining', category_icon: 'utensils', category_color: '#F59E0B',
  };
  const summary = {
    incomeThisMonth: 5500, expenseThisMonth: 2200, balance: 3300,
    savingsRate: 60, incomeDelta: 2, expenseDelta: -4,
  };
  const services = {
    auth: {
      register: async () => ({ user, token: 'created-token' }),
      login: async () => ({ user, token: 'created-token' }),
      getMe: async () => user,
    },
    categories: {
      list: async () => [category],
      create: async () => ({ ...category, id: 5, is_default: false }),
      update: async () => category,
      delete: async () => ({ message: 'Category deleted' }),
    },
    transactions: {
      list: async () => [transaction],
      create: async () => transaction,
      get: async () => transaction,
      update: async () => transaction,
      delete: async () => ({ message: 'Transaction deleted' }),
      analyze: async () => ({ insight: 'Regular dining spend', highlight: 'Lunches' }),
    },
    budgets: {
      list: async () => [{
        id: 9, user_id: 42, category_id: 4, amount: '500.00', spent: '125.50',
        period: 'monthly', start_date: '2026-11-01', category_name: 'Food & Dining',
      }],
      create: async () => ({ id: 9, category_id: 4, amount: '500.00', period: 'monthly' }),
      update: async () => ({ id: 9, amount: '550.00', period: 'monthly' }),
      delete: async () => ({ message: 'Budget deleted' }),
      analyze: async () => ({ analyses: [{ budgetId: 9, status: 'good', message: 'On track' }] }),
    },
    dashboard: {
      summary: async () => summary,
      categoryBreakdown: async () => [{
        category_id: 4, category_name: 'Food & Dining', category_icon: 'utensils',
        category_color: '#F59E0B', total: '125.50', transaction_count: '4',
      }],
      monthlyTrend: async () => [{ month: '2026-11', income: '5500.00', expense: '2200.00' }],
    },
    insights: {
      list: async () => [],
      generate: async () => ({
        id: 2, user_id: 42, insight_type: 'monthly_summary', period_start: '2026-11-01',
        period_end: '2026-11-03', content_json: { summary: 'Spending is steady' },
        created_at: '2026-11-03T10:00:00.000Z',
      }),
    },
    gemini: {},
  };

  before(async () => {
    const testingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService).useValue(services.auth)
      .overrideProvider(CategoriesService).useValue(services.categories)
      .overrideProvider(TransactionsService).useValue(services.transactions)
      .overrideProvider(BudgetsService).useValue(services.budgets)
      .overrideProvider(DashboardService).useValue(services.dashboard)
      .overrideProvider(InsightsService).useValue(services.insights)
      .overrideProvider(GeminiService).useValue(services.gemini)
      .compile();
    app = testingModule.createNestApplication();
    app.setGlobalPrefix('api', { exclude: ['health'] });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    token = await app.get(JwtService).signAsync({ userId: user.id });
  });

  after(async () => app.close());

  it('exposes health and validation errors', async () => {
    const health = await request(app.getHttpServer()).get('/health').expect(200);
    assert.equal(health.body.status, 'OK');
    assert.equal(typeof health.body.uptime, 'number');
    assert.ok(Number.isFinite(Date.parse(health.body.timestamp)));
    const invalid = await request(app.getHttpServer())
      .post('/api/transactions')
      .set('Authorization', 'Bearer ' + token)
      .send({ amount: 0, type: 'expense', transactionDate: '2026-11-03' })
      .expect(400);
    assert.match(invalid.body.message, /amount must not be less than 0.01/);
  });

  it('requires a valid bearer token for protected routes', async () => {
    await request(app.getHttpServer()).get('/api/auth/me')
      .expect(401, { message: 'Not authorized, no token' });
    await request(app.getHttpServer()).get('/api/auth/me')
      .set('Authorization', 'Bearer invalid').expect(401);
    await request(app.getHttpServer()).get('/api/auth/me')
      .set('Authorization', 'Bearer ' + token).expect(200, user);
  });

  it('supports authenticated CRUD and preserves date and numeric wire formats', async () => {
    const authorization = 'Bearer ' + token;
    const categories = await request(app.getHttpServer()).get('/api/categories')
      .set('Authorization', authorization).expect(200);
    assert.equal(categories.body[0].user_id, 42);
    await request(app.getHttpServer()).post('/api/categories').set('Authorization', authorization)
      .send({ name: 'Side income', type: 'income' }).expect(201);
    await request(app.getHttpServer()).post('/api/transactions').set('Authorization', authorization)
      .send({ amount: 0, type: 'expense', transactionDate: '2026-11-03' }).expect(400);
    await request(app.getHttpServer()).post('/api/transactions/analyze').set('Authorization', authorization)
      .send({ transactionIds: [12] }).expect(200, { insight: 'Regular dining spend', highlight: 'Lunches' });
    const result = await request(app.getHttpServer()).get('/api/transactions')
      .set('Authorization', authorization).expect(200);
    assert.deepEqual(
      { amount: result.body[0].amount, date: result.body[0].transaction_date },
      { amount: '8.90', date: '2026-11-03' },
    );
    await request(app.getHttpServer()).delete('/api/transactions/12')
      .set('Authorization', authorization).expect(200, { message: 'Transaction deleted' });
  });

  it('returns budget/dashboard aggregates and enforces the auth and AI limits', async () => {
    const authorization = 'Bearer ' + token;
    const budgets = await request(app.getHttpServer()).get('/api/budgets')
      .set('Authorization', authorization).expect(200);
    assert.deepEqual(
      { amount: budgets.body[0].amount, spent: budgets.body[0].spent },
      { amount: '500.00', spent: '125.50' },
    );
    await request(app.getHttpServer()).get('/api/dashboard/summary')
      .set('Authorization', authorization).expect(200, summary);
    await request(app.getHttpServer()).post('/api/budgets/analyze')
      .set('Authorization', authorization).expect(200, { analyses: [{ budgetId: 9, status: 'good', message: 'On track' }] });
    const trend = await request(app.getHttpServer()).get('/api/dashboard/monthly-trend')
      .set('Authorization', authorization).expect(200);
    assert.equal(trend.body[0].expense, '2200.00');

    for (let i = 0; i < 5; i += 1) {
      await request(app.getHttpServer()).post('/api/auth/login')
        .send({ email: 'taylor@example.com', password: 'secret1' });
    }
    await request(app.getHttpServer()).post('/api/auth/login')
      .send({ email: 'taylor@example.com', password: 'secret1' }).expect(429);
    await request(app.getHttpServer()).post('/api/auth/register')
      .send({ name: 'Another user', email: 'other@example.com', password: 'secret1' }).expect(429);

    for (let i = 0; i < 3; i += 1) {
      await request(app.getHttpServer()).post('/api/insights/generate')
        .set('Authorization', authorization).send({ type: 'monthly_summary' });
    }
    await request(app.getHttpServer()).post('/api/budgets/analyze')
      .set('Authorization', authorization).expect(429);
    const otherUserToken = await app.get(JwtService).signAsync({ userId: 43 });
    await request(app.getHttpServer()).post('/api/budgets/analyze')
      .set('Authorization', 'Bearer ' + otherUserToken)
      .expect(200, { analyses: [{ budgetId: 9, status: 'good', message: 'On track' }] });
  });
});
