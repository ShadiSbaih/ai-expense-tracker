import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { BadRequestException } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseSchema } from '../database/schema.js';
import type { CreateTransactionDto, TransactionQueryDto, UpdateTransactionDto } from './dto/transaction.dto.js';

type Database = NodePgDatabase<DatabaseSchema>;
type Row = Record<string, unknown>;

@Injectable()
export class TransactionsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findAll(userId: number, filters: TransactionQueryDto): Promise<Row[]> {
    const conditions: SQL[] = [sql`t.user_id = ${userId}`];
    if (filters.startDate) conditions.push(sql`t.transaction_date >= ${filters.startDate}`);
    if (filters.endDate) conditions.push(sql`t.transaction_date <= ${filters.endDate}`);
    if (filters.categoryId) conditions.push(sql`t.category_id = ${filters.categoryId}`);
    if (filters.type) conditions.push(sql`t.type = ${filters.type}`);
    if (filters.search) {
      const pattern = `%${filters.search}%`;
      conditions.push(sql`(t.description ILIKE ${pattern} OR t.notes ILIKE ${pattern})`);
    }
    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;
    const result = await this.db.execute(sql`
      SELECT t.*, c.name AS category_name, c.icon AS category_icon, c.color AS category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE ${sql.join(conditions, sql` AND `)}
      ORDER BY t.transaction_date DESC, t.id DESC
      LIMIT ${limit} OFFSET ${offset}
    `);
    return result.rows as Row[];
  }

  async create(userId: number, input: CreateTransactionDto): Promise<Row | undefined> {
    if (input.categoryId != null) await this.assertCategoryOwned(userId, input.categoryId);
    const result = await this.db.execute(sql`
      INSERT INTO transactions (user_id, category_id, amount, type, description, notes, transaction_date)
      VALUES (${userId}, ${input.categoryId ?? null}, ${input.amount}, ${input.type}, ${input.description ?? null}, ${input.notes ?? null}, ${input.transactionDate})
      RETURNING *
    `);
    return result.rows[0] as Row | undefined;
  }

  async findById(userId: number, id: number): Promise<Row | undefined> {
    const result = await this.db.execute(sql`
      SELECT t.*, c.name AS category_name, c.icon AS category_icon, c.color AS category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ${id} AND t.user_id = ${userId}
    `);
    return result.rows[0] as Row | undefined;
  }

  async update(userId: number, id: number, input: UpdateTransactionDto): Promise<Row | undefined> {
    if (input.categoryId != null) await this.assertCategoryOwned(userId, input.categoryId);
    const result = await this.db.execute(sql`
      UPDATE transactions
      SET category_id = COALESCE(${input.categoryId ?? null}, category_id),
          amount = COALESCE(${input.amount ?? null}, amount),
          type = COALESCE(${input.type ?? null}, type),
          description = COALESCE(${input.description ?? null}, description),
          notes = COALESCE(${input.notes ?? null}, notes),
          transaction_date = COALESCE(${input.transactionDate ?? null}, transaction_date)
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING *
    `);
    return result.rows[0] as Row | undefined;
  }

  async delete(userId: number, id: number): Promise<boolean> {
    const result = await this.db.execute(sql`
      DELETE FROM transactions WHERE id = ${id} AND user_id = ${userId} RETURNING id
    `);
    return result.rows.length > 0;
  }

  async findForAnalysis(userId: number, ids: number[]): Promise<Row[]> {
    const result = await this.db.execute(sql`
      SELECT t.id, t.amount, t.type, t.description, t.transaction_date,
             c.name AS category_name
      FROM transactions t
      LEFT JOIN categories c ON c.id = t.category_id
      WHERE t.user_id = ${userId} AND t.id = ANY(${ids}::int[])
      ORDER BY t.transaction_date DESC
    `);
    return result.rows as Row[];
  }

  async findCurrency(userId: number): Promise<string> {
    const result = await this.db.execute(sql`SELECT currency FROM users WHERE id = ${userId}`);
    return String((result.rows[0] as { currency?: string } | undefined)?.currency ?? 'USD');
  }

  private async assertCategoryOwned(userId: number, categoryId: number): Promise<void> {
    const result = await this.db.execute(sql`
      SELECT id FROM categories WHERE id = ${categoryId} AND user_id = ${userId}
    `);
    if (!result.rows.length) throw new BadRequestException('Category not found');
  }
}
