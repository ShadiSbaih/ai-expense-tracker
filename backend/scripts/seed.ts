import 'dotenv/config';
import { hash } from 'bcryptjs';
import { Client } from 'pg';
import { defaultCategories } from '../src/auth/default-categories.js';

const demoUser = {
  name: process.env.SEED_NAME ?? 'Alex',
  email: process.env.SEED_EMAIL ?? 'alex@timetoprogram.com',
  password: process.env.SEED_PASSWORD ?? 'Test@1234',
  currency: process.env.SEED_CURRENCY ?? 'USD',
};

const pool = new Client({ connectionString: process.env.DATABASE_URL });

async function seed(): Promise<void> {
await pool.connect();
try {
  await pool.query('BEGIN');
  await pool.query('DELETE FROM users WHERE email = $1', [demoUser.email]);
  const passwordHash = await hash(demoUser.password, 10);
  const userResult = await pool.query<{ id: number }>(
    'INSERT INTO users (name, email, password_hash, currency) VALUES ($1, $2, $3, $4) RETURNING id',
    [demoUser.name, demoUser.email, passwordHash, demoUser.currency],
  );
  const userId = userResult.rows[0]?.id;
  if (!userId) throw new Error('Could not create demo user');

  const categoryIds = new Map<string, number>();
  for (const category of defaultCategories) {
    const result = await pool.query<{ id: number }>(
      'INSERT INTO categories (user_id, name, type, icon, color, is_default) VALUES ($1, $2, $3, $4, $5, true) RETURNING id',
      [userId, category.name, category.type, category.icon, category.color],
    );
    const id = result.rows[0]?.id;
    if (id) categoryIds.set(category.name, id);
  }

  const transactions: Array<{
    category: string; amount: number; type: 'income' | 'expense'; description: string; date: string;
  }> = [];
  const today = new Date();
  for (let monthsAgo = 11; monthsAgo >= 0; monthsAgo -= 1) {
    const monthStart = new Date(today.getFullYear(), today.getMonth() - monthsAgo, 1);
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
    const lastDay = monthsAgo === 0 ? today.getDate() : monthEnd.getDate();
    const date = (day: number) =>
      monthStart.getFullYear() + '-' + String(monthStart.getMonth() + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    const add = (day: number, category: string, amount: number, type: 'income' | 'expense', description: string) => {
      if (day <= lastDay) transactions.push({ category, amount, type, description, date: date(day) });
    };

    add(1, 'Salary', 2750, 'income', 'Salary deposit');
    add(15, 'Salary', 2750, 'income', 'Salary deposit');
    add(2, 'Rent', 1800, 'expense', 'Monthly rent');
    add(8, 'Utilities', 92, 'expense', 'Electricity');
    add(13, 'Utilities', 55, 'expense', 'Internet');
    add(3, 'Entertainment', 15.99, 'expense', 'Netflix');
    add(5, 'Entertainment', 10.99, 'expense', 'Spotify');
    add(7, 'Entertainment', 9.99, 'expense', 'YouTube Premium');
    for (let day = 1; day <= lastDay; day += 1) {
      const weekday = new Date(monthStart.getFullYear(), monthStart.getMonth(), day).getDay();
      if (weekday > 0 && weekday < 6) {
        add(day, 'Food & Dining', 5 + (day % 4), 'expense', 'Coffee');
        if (day % 2 === 0) add(day, 'Transportation', 3 + (day % 4), 'expense', 'Transit');
      } else if (day % 2 === 0) {
        add(day, 'Food & Dining', 35 + (day % 28), 'expense', 'Dinner out');
      }
      if (weekday === 0) add(day, 'Groceries', 70 + (day % 40), 'expense', 'Weekly groceries');
    }
  }

  for (const txn of transactions) {
    const categoryId = categoryIds.get(txn.category);
    if (!categoryId) continue;
    await pool.query(
      'INSERT INTO transactions (user_id, category_id, amount, type, description, transaction_date) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, categoryId, txn.amount.toFixed(2), txn.type, txn.description, txn.date],
    );
  }

  const firstOfMonth =
    today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-01';
  for (const [name, amount] of [
    ['Food & Dining', 600], ['Groceries', 500], ['Entertainment', 120],
    ['Transportation', 350], ['Shopping', 200],
  ] as const) {
    const categoryId = categoryIds.get(name);
    if (!categoryId) continue;
    await pool.query(
      "INSERT INTO budgets (user_id, category_id, amount, period, start_date) VALUES ($1, $2, $3, 'monthly', $4)",
      [userId, categoryId, amount.toFixed(2), firstOfMonth],
    );
  }

  await pool.query('COMMIT');
  console.log('Seeded ' + demoUser.email + ' with ' + defaultCategories.length + ' categories, ' + transactions.length + ' transactions, and 5 budgets.');
  console.log('Demo password: ' + demoUser.password);
} catch (error) {
  await pool.query('ROLLBACK');
  throw error;
} finally {
  await pool.end();
}
}

void seed().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
