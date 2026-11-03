import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseSchema } from '../database/schema.js';

type Database = NodePgDatabase<DatabaseSchema>;
type Row = Record<string, unknown>;

@Injectable()
export class InsightsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findAll(userId: number): Promise<Row[]> {
    const result = await this.db.execute(sql`
      SELECT * FROM ai_insights WHERE user_id = ${userId}
      ORDER BY created_at DESC LIMIT 50
    `);
    return result.rows as Row[];
  }

  async monthlyData(userId: number): Promise<Row> {
    const result = await this.db.execute(sql`
      WITH current_month AS (
        SELECT SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
               SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
        FROM transactions
        WHERE user_id = ${userId} AND transaction_date >= date_trunc('month', CURRENT_DATE)
      ),
      breakdown AS (
        SELECT c.name AS category, SUM(t.amount) AS amount
        FROM transactions t JOIN categories c ON c.id = t.category_id
        WHERE t.user_id = ${userId} AND t.type = 'expense'
          AND t.transaction_date >= date_trunc('month', CURRENT_DATE)
        GROUP BY c.name ORDER BY amount DESC
      ),
      trend AS (
        SELECT to_char(date_trunc('month', transaction_date), 'YYYY-MM') AS month,
               SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
               SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expenses
        FROM transactions
        WHERE user_id = ${userId}
          AND transaction_date >= date_trunc('month', CURRENT_DATE) - INTERVAL '3 months'
          AND transaction_date < date_trunc('month', CURRENT_DATE)
        GROUP BY 1 ORDER BY 1
      )
      SELECT (SELECT income FROM current_month) AS income,
             (SELECT expense FROM current_month) AS expense,
             (SELECT json_agg(breakdown) FROM breakdown) AS breakdown,
             (SELECT json_agg(trend) FROM trend) AS trend
    `);
    return (result.rows[0] ?? {}) as Row;
  }

  async savingsData(userId: number): Promise<{ categories: Row[]; income: unknown }> {
    const [top, income] = await Promise.all([
      this.db.execute(sql`
        SELECT c.name AS category, SUM(t.amount) AS amount, COUNT(t.id) AS count
        FROM transactions t JOIN categories c ON c.id = t.category_id
        WHERE t.user_id = ${userId} AND t.type = 'expense'
          AND t.transaction_date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY c.name ORDER BY amount DESC LIMIT 5
      `),
      this.db.execute(sql`
        SELECT COALESCE(SUM(amount), 0) AS income
        FROM transactions WHERE user_id = ${userId} AND type = 'income'
          AND transaction_date >= CURRENT_DATE - INTERVAL '30 days'
      `),
    ]);
    return {
      categories: top.rows as Row[],
      income: (income.rows[0] as { income?: unknown } | undefined)?.income,
    };
  }

  async budgetForCategory(userId: number, categoryId: number): Promise<Row | undefined> {
    const result = await this.db.execute(sql`
      SELECT b.*, c.name AS category_name,
        COALESCE((
          SELECT SUM(amount) FROM transactions
          WHERE user_id = b.user_id AND category_id = b.category_id
            AND type = 'expense' AND transaction_date >= date_trunc('month', CURRENT_DATE)
        ), 0) AS spent
      FROM budgets b JOIN categories c ON c.id = b.category_id
      WHERE b.user_id = ${userId} AND b.category_id = ${categoryId}
    `);
    return result.rows[0] as Row | undefined;
  }

  async currencyForUser(userId: number): Promise<string> {
    const result = await this.db.execute(sql`SELECT currency FROM users WHERE id = ${userId}`);
    return String((result.rows[0] as { currency?: string } | undefined)?.currency ?? 'USD');
  }

  async create(userId: number, input: {
    type: string;
    periodStart: string | null;
    periodEnd: string | null;
    content: Record<string, unknown>;
  }): Promise<Row | undefined> {
    const result = await this.db.execute(sql`
      INSERT INTO ai_insights (user_id, insight_type, period_start, period_end, content_json)
      VALUES (${userId}, ${input.type}, ${input.periodStart}, ${input.periodEnd}, ${JSON.stringify(input.content)}::jsonb)
      RETURNING *
    `);
    return result.rows[0] as Row | undefined;
  }
}
