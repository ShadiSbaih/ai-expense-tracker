import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseSchema } from '../database/schema.js';

type Database = NodePgDatabase<DatabaseSchema>;
type Row = Record<string, unknown>;

@Injectable()
export class DashboardRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async summary(userId: number): Promise<Row> {
    const result = await this.db.execute(sql`
      WITH monthly AS (
        SELECT date_trunc('month', transaction_date) AS month, type, SUM(amount) AS total
        FROM transactions
        WHERE user_id = ${userId}
          AND transaction_date >= date_trunc('month', CURRENT_DATE) - INTERVAL '1 month'
        GROUP BY 1, 2
      )
      SELECT
        COALESCE(SUM(CASE WHEN month = date_trunc('month', CURRENT_DATE) AND type = 'income' THEN total END), 0) AS income_this_month,
        COALESCE(SUM(CASE WHEN month = date_trunc('month', CURRENT_DATE) AND type = 'expense' THEN total END), 0) AS expense_this_month,
        COALESCE(SUM(CASE WHEN month = date_trunc('month', CURRENT_DATE) - INTERVAL '1 month' AND type = 'income' THEN total END), 0) AS income_last_month,
        COALESCE(SUM(CASE WHEN month = date_trunc('month', CURRENT_DATE) - INTERVAL '1 month' AND type = 'expense' THEN total END), 0) AS expense_last_month
      FROM monthly
    `);
    return (result.rows[0] ?? {}) as Row;
  }

  async categoryBreakdown(userId: number): Promise<Row[]> {
    const result = await this.db.execute(sql`
      SELECT c.id AS category_id, c.name AS category_name, c.icon AS category_icon,
             c.color AS category_color, SUM(t.amount) AS total, COUNT(t.id) AS transaction_count
      FROM transactions t
      JOIN categories c ON c.id = t.category_id
      WHERE t.user_id = ${userId} AND t.type = 'expense'
        AND t.transaction_date >= date_trunc('month', CURRENT_DATE)
      GROUP BY c.id
      ORDER BY total DESC
    `);
    return result.rows as Row[];
  }

  async monthlyTrend(userId: number): Promise<Row[]> {
    const result = await this.db.execute(sql`
      SELECT to_char(date_trunc('month', transaction_date), 'YYYY-MM') AS month,
             SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
             SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
      FROM transactions
      WHERE user_id = ${userId}
        AND transaction_date >= date_trunc('month', CURRENT_DATE) - INTERVAL '5 months'
      GROUP BY 1
      ORDER BY 1
    `);
    return result.rows as Row[];
  }
}
