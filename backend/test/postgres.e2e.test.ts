import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { ApiExceptionFilter } from '../src/common/api-exception.filter.js';
import { GeminiService } from '../src/ai/gemini.service.js';

const integration = process.env.DATABASE_URL_TEST ? describe : describe.skip;

integration('Expense Tracker PostgreSQL integration', () => {
  let app: INestApplication;

  before(async () => {
    const testingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(GeminiService)
      .useValue({
        generateMonthlyInsight: async () => ({
          summary: 'Your monthly spending is balanced.',
          healthScore: 82,
          highlights: ['Income is above expenses'],
          concerns: [],
          recommendations: [],
        }),
        analyzeBudgets: async () => ({
          analyses: [{ budgetId: 1, status: 'good', message: 'On track' }],
        }),
      })
      .compile();
    app = testingModule.createNestApplication();
    app.setGlobalPrefix('api', { exclude: ['health'] });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  after(async () => app.close());

  it('persists registration, scopes records by owner, and returns date/numeric aggregates', async () => {
    const suffix = Date.now() + '-' + Math.random().toString(36).slice(2);
    const signup = async (email: string) => {
      const result = await request(app.getHttpServer()).post('/api/auth/register')
        .send({ name: 'Test User', email, password: 'secret123', currency: 'USD' })
        .expect(201);
      assert.equal(typeof result.body.user.created_at, 'string');
      return { user: result.body.user, token: result.body.token as string };
    };
    const owner = await signup('owner-' + suffix + '@example.com');
    const other = await signup('other-' + suffix + '@example.com');
    const ownerAuth = 'Bearer ' + owner.token;
    const otherAuth = 'Bearer ' + other.token;

    const categories = await request(app.getHttpServer()).get('/api/categories')
      .set('Authorization', ownerAuth).expect(200);
    const foodCategory = categories.body.find((item: { name: string }) => item.name === 'Food & Dining');
    assert.ok(foodCategory);

    const createdCategory = await request(app.getHttpServer()).post('/api/categories')
      .set('Authorization', ownerAuth)
      .send({ name: 'Integration category', type: 'expense' })
      .expect(201);
    const updatedCategory = await request(app.getHttpServer()).put('/api/categories/' + createdCategory.body.id)
      .set('Authorization', ownerAuth)
      .send({ name: 'Updated integration category' })
      .expect(200);
    assert.equal(updatedCategory.body.name, 'Updated integration category');
    await request(app.getHttpServer()).put('/api/categories/' + createdCategory.body.id)
      .set('Authorization', otherAuth).send({ name: 'Unauthorized edit' })
      .expect(404, { message: 'Category not found' });
    await request(app.getHttpServer()).delete('/api/categories/' + createdCategory.body.id)
      .set('Authorization', otherAuth).expect(404, { message: 'Category not found' });
    await request(app.getHttpServer()).delete('/api/categories/' + createdCategory.body.id)
      .set('Authorization', ownerAuth).expect(200, { message: 'Category deleted' });

    const date = new Date().toISOString().slice(0, 10);
    const created = await request(app.getHttpServer()).post('/api/transactions')
      .set('Authorization', ownerAuth)
      .send({
        categoryId: foodCategory.id, amount: 17.25, type: 'expense',
        description: 'Database integration lunch', transactionDate: date,
      })
      .expect(201);
    assert.equal(created.body.amount, '17.25');
    assert.equal(created.body.transaction_date, date);

    await request(app.getHttpServer()).get('/api/transactions/' + created.body.id)
      .set('Authorization', otherAuth).expect(404, { message: 'Transaction not found' });
    const updated = await request(app.getHttpServer()).put('/api/transactions/' + created.body.id)
      .set('Authorization', ownerAuth)
      .send({ amount: 17.25, description: 'Updated integration lunch' })
      .expect(200);
    assert.equal(updated.body.description, 'Updated integration lunch');
    await request(app.getHttpServer()).put('/api/transactions/' + created.body.id)
      .set('Authorization', otherAuth).send({ description: 'Unauthorized edit' })
      .expect(404, { message: 'Transaction not found' });
    await request(app.getHttpServer()).delete('/api/transactions/' + created.body.id)
      .set('Authorization', otherAuth).expect(404, { message: 'Transaction not found' });
    await request(app.getHttpServer()).post('/api/transactions')
      .set('Authorization', otherAuth)
      .send({ categoryId: foodCategory.id, amount: 10, type: 'expense', transactionDate: date })
      .expect(400, { message: 'Category not found' });

    const createdBudget = await request(app.getHttpServer()).post('/api/budgets')
      .set('Authorization', ownerAuth).send({ categoryId: foodCategory.id, amount: 200 }).expect(201);
    await request(app.getHttpServer()).post('/api/budgets')
      .set('Authorization', ownerAuth).send({ categoryId: foodCategory.id, amount: 200 })
      .expect(400, { message: 'Budget already exists for this category and period' });
    const updatedBudget = await request(app.getHttpServer()).put('/api/budgets/' + createdBudget.body.id)
      .set('Authorization', ownerAuth).send({ amount: 225 }).expect(200);
    assert.equal(updatedBudget.body.amount, '225.00');
    await request(app.getHttpServer()).put('/api/budgets/' + createdBudget.body.id)
      .set('Authorization', otherAuth).send({ amount: 250 })
      .expect(404, { message: 'Budget not found' });
    await request(app.getHttpServer()).delete('/api/budgets/' + createdBudget.body.id)
      .set('Authorization', otherAuth).expect(404, { message: 'Budget not found' });
    const budgets = await request(app.getHttpServer()).get('/api/budgets')
      .set('Authorization', ownerAuth).expect(200);
    const budget = budgets.body.find((item: { category_id: number }) => item.category_id === foodCategory.id);
    assert.deepEqual({ amount: budget.amount, spent: budget.spent }, { amount: '225.00', spent: '17.25' });

    const summary = await request(app.getHttpServer()).get('/api/dashboard/summary')
      .set('Authorization', ownerAuth).expect(200);
    assert.deepEqual(
      { expense: summary.body.expenseThisMonth, balance: summary.body.balance },
      { expense: 17.25, balance: -17.25 },
    );
    const breakdown = await request(app.getHttpServer()).get('/api/dashboard/category-breakdown')
      .set('Authorization', ownerAuth).expect(200);
    assert.deepEqual(
      { total: breakdown.body[0].total, count: breakdown.body[0].transaction_count },
      { total: '17.25', count: '1' },
    );

    const generated = await request(app.getHttpServer()).post('/api/insights/generate')
      .set('Authorization', ownerAuth).send({ type: 'monthly_summary' }).expect(201);
    assert.equal(generated.body.content_json.healthScore, 82);
    assert.equal(typeof generated.body.created_at, 'string');

    await request(app.getHttpServer()).post('/api/budgets/analyze')
      .set('Authorization', ownerAuth).expect(200);
    await request(app.getHttpServer()).delete('/api/transactions/' + created.body.id)
      .set('Authorization', ownerAuth).expect(200, { message: 'Transaction deleted' });
    await request(app.getHttpServer()).delete('/api/budgets/' + createdBudget.body.id)
      .set('Authorization', ownerAuth).expect(200, { message: 'Budget deleted' });
  });
});
