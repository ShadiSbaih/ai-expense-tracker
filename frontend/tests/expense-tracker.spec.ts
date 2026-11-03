import { expect, test, type Page, type Route } from '@playwright/test';

const user = { id: 1, name: 'Taylor Reed', email: 'taylor@example.com', currency: 'USD' };
const categories = [
  { id: 1, user_id: 1, name: 'Food & Dining', type: 'expense', icon: 'utensils', color: '#F59E0B', is_default: true },
  { id: 2, user_id: 1, name: 'Salary', type: 'income', icon: 'briefcase', color: '#10B981', is_default: true },
];

async function mockApi(page: Page): Promise<void> {
  const state = {
    transactions: [] as Array<Record<string, unknown>>,
    budgets: [] as Array<Record<string, unknown>>,
    insights: [] as Array<Record<string, unknown>>,
    nextId: 10,
  };

  await page.route(/\/api\/(?:auth|categories|transactions|budgets|dashboard|insights)(?:\/|[?#]|$)/, async (route: Route) => {
    const { pathname } = new URL(route.request().url());
    const method = route.request().method();
    const body = method === 'POST' || method === 'PUT'
      ? route.request().postDataJSON() as Record<string, unknown>
      : {};

    if (pathname.endsWith('/auth/login') || pathname.endsWith('/auth/register')) {
      return route.fulfill({ json: { user, token: 'playwright-jwt' } });
    }
    if (pathname.endsWith('/auth/me')) return route.fulfill({ json: user });

    if (pathname.endsWith('/categories') && method === 'GET') return route.fulfill({ json: categories });
    if (pathname.endsWith('/categories') && method === 'POST') {
      const created = { ...body, id: state.nextId++, user_id: user.id, is_default: false };
      return route.fulfill({ status: 201, json: created });
    }
    if (/\/categories\/\d+$/.test(pathname) && method === 'DELETE') {
      return route.fulfill({ json: { message: 'Category deleted' } });
    }

    if (pathname.endsWith('/transactions/analyze')) {
      return route.fulfill({ status: 200, json: { insight: 'A steady pattern', highlight: 'Consistent' } });
    }
    if (pathname.endsWith('/transactions') && method === 'GET') return route.fulfill({ json: state.transactions });
    if (pathname.endsWith('/transactions') && method === 'POST') {
      const category = categories.find((item) => item.id === Number(body.categoryId));
      const created = {
        id: state.nextId++, user_id: user.id, category_id: body.categoryId ?? null,
        amount: Number(body.amount).toFixed(2), type: body.type, description: body.description ?? null,
        notes: body.notes ?? null, transaction_date: body.transactionDate,
        category_name: category?.name ?? null, category_icon: category?.icon ?? null,
        category_color: category?.color ?? null,
      };
      state.transactions.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (/\/transactions\/\d+$/.test(pathname) && method === 'DELETE') {
      const id = Number(pathname.split('/').at(-1));
      state.transactions = state.transactions.filter((item) => item.id !== id);
      return route.fulfill({ json: { message: 'Transaction deleted' } });
    }

    if (pathname.endsWith('/budgets/analyze')) {
      return route.fulfill({ status: 200, json: { analyses: state.budgets.map((budget) => ({
        budgetId: budget.id, status: 'good', message: 'On track',
      })) } });
    }
    if (pathname.endsWith('/budgets') && method === 'GET') return route.fulfill({ json: state.budgets });
    if (pathname.endsWith('/budgets') && method === 'POST') {
      const category = categories.find((item) => item.id === Number(body.categoryId));
      const created = {
        ...body, id: state.nextId++, user_id: user.id, amount: Number(body.amount).toFixed(2),
        period: body.period ?? 'monthly', start_date: '2026-11-01', spent: '0.00',
        category_name: category?.name ?? 'Category', category_icon: category?.icon ?? null,
        category_color: category?.color ?? null,
      };
      state.budgets.push(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (/\/budgets\/\d+$/.test(pathname) && method === 'DELETE') {
      const id = Number(pathname.split('/').at(-1));
      state.budgets = state.budgets.filter((item) => item.id !== id);
      return route.fulfill({ json: { message: 'Budget deleted' } });
    }

    if (pathname.endsWith('/dashboard/summary')) {
      const expenses = state.transactions.filter((item) => item.type === 'expense')
        .reduce((sum, item) => sum + Number(item.amount), 0);
      return route.fulfill({ json: {
        incomeThisMonth: 0, expenseThisMonth: expenses, balance: -expenses,
        savingsRate: 0, incomeDelta: 0, expenseDelta: 0,
      } });
    }
    if (pathname.endsWith('/dashboard/monthly-trend')) return route.fulfill({ json: [] });
    if (pathname.endsWith('/dashboard/category-breakdown')) return route.fulfill({ json: [] });

    if (pathname.endsWith('/insights/generate')) {
      const created = {
        id: state.nextId++, user_id: user.id, insight_type: body.type,
        period_start: null, period_end: null,
        content_json: { summary: 'Your spending is steady this month', healthScore: 78 },
        created_at: new Date().toISOString(),
      };
      state.insights.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (pathname.endsWith('/insights') && method === 'GET') return route.fulfill({ json: state.insights });

    return route.fulfill({ status: 404, json: { message: 'Not found' } });
  });
}

async function signIn(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByPlaceholder('you@example.com').fill(user.email);
  await page.locator('input[type="password"]').fill('secret1');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('registers and opens the dashboard', async ({ page }) => {
  await page.goto('/register');
  await page.getByPlaceholder('Alex').fill('Taylor Reed');
  await page.getByPlaceholder('you@example.com').fill(user.email);
  await page.getByPlaceholder('At least 6 characters').fill('secret1');
  await page.getByRole('button', { name: 'Create Account' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('creates a transaction and budget, then refreshes dashboard queries', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Transactions' }).click();
  await page.getByRole('button', { name: 'Add Transaction' }).click();
  await page.locator('input[type="number"]').fill('42.50');
  await page.locator('select').last().selectOption('1');
  await page.getByPlaceholder('e.g. Coffee at Starbucks').fill('Lunch');
  await page.locator('input[type="date"]').fill('2026-11-03');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Lunch')).toBeVisible();

  await page.getByRole('link', { name: 'Budgets' }).click();
  await page.getByRole('button', { name: 'Add Budget' }).click();
  await page.locator('select').first().selectOption('1');
  await page.locator('input[type="number"]').fill('300');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Food & Dining').first()).toBeVisible();

  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByText('Lunch')).toBeVisible();
  await expect(page.getByText('$42.50', { exact: true })).toBeVisible();
});

test('generates and displays an AI insight', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'AI Insights' }).click();
  await page.getByRole('button', { name: /Monthly Summary/ }).click();
  await expect(page.getByText('Your spending is steady this month').first()).toBeVisible();
});
