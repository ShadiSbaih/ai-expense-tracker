import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseSchema } from '../database/schema.js';
import type { CreateBudgetDto, UpdateBudgetDto } from './dto/budget.dto.js';

type Database = NodePgDatabase<DatabaseSchema>;
type Row = Record<string, unknown>;

@Injectable()
export class BudgetsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findAll(userId: number): Promise<Row[]> {
    const result = await this.db.execute(sql`
      SELECT b.id, b.category_id, b.amount, b.period, b.start_date,
             c.name AS category_name, c.icon AS category_icon, c.color AS category_color,
             COALESCE(SUM(t.amount), 0) AS spent
      FROM budgets b
      JOIN categories c ON c.id = b.category_id
      LEFT JOIN transactions t
        ON t.category_id = b.category_id
        AND t.user_id = b.user_id
        AND t.type = 'expense'
        AND ((b.period = 'monthly' AND t.transaction_date >= date_trunc('month', CURRENT_DATE))
          OR (b.period = 'weekly' AND t.transaction_date >= date_trunc('week', CURRENT_DATE)))
      WHERE b.user_id = ${userId}
      GROUP BY b.id, c.name, c.icon, c.color
      ORDER BY c.name
    `);
    return result.rows as Row[];
  }

  async create(userId: number, input: CreateBudgetDto, startDate: string): Promise<Row | undefined> {
    const category = await this.db.execute(sql`
      SELECT id FROM categories WHERE id = ${input.categoryId} AND user_id = ${userId}
    `);
    if (!category.rows.length) throw new BadRequestException('Category not found');
    const result = await this.db.execute(sql`
      INSERT INTO budgets (user_id, category_id, amount, period, start_date)
      VALUES (${userId}, ${input.categoryId}, ${input.amount}, ${input.period ?? 'monthly'}, ${input.startDate ?? startDate})
      RETURNING *
    `);
    return result.rows[0] as Row | undefined;
  }

  async update(userId: number, id: number, input: UpdateBudgetDto): Promise<Row | undefined> {
    const result = await this.db.execute(sql`
      UPDATE budgets
      SET amount = COALESCE(${input.amount ?? null}, amount),
          period = COALESCE(${input.period ?? null}, period)
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING *
    `);
    return result.rows[0] as Row | undefined;
  }

  async delete(userId: number, id: number): Promise<boolean> {
    const result = await this.db.execute(sql`
      DELETE FROM budgets WHERE id = ${id} AND user_id = ${userId} RETURNING id
    `);
    return result.rows.length > 0;
  }

  async budgetsForAnalysis(userId: number): Promise<Row[]> {
    const result = await this.db.execute(sql`
      SELECT b.id, b.amount, b.period, c.name AS category_name,
             COALESCE(SUM(t.amount), 0) AS spent
      FROM budgets b
      JOIN categories c ON c.id = b.category_id
      LEFT JOIN transactions t
        ON t.category_id = b.category_id AND t.user_id = b.user_id AND t.type = 'expense'
        AND ((b.period = 'monthly' AND t.transaction_date >= date_trunc('month', CURRENT_DATE))
          OR (b.period = 'weekly' AND t.transaction_date >= date_trunc('week', CURRENT_DATE)))
      WHERE b.user_id = ${userId}
      GROUP BY b.id, c.name
    `);
    return result.rows as Row[];
  }

  async currencyForUser(userId: number): Promise<string> {
    const result = await this.db.execute(sql`SELECT currency FROM users WHERE id = ${userId}`);
    return String((result.rows[0] as { currency?: string } | undefined)?.currency ?? 'USD');
  }
}
