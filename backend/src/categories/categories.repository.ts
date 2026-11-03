import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseSchema } from '../database/schema.js';

type Database = NodePgDatabase<DatabaseSchema>;
type Row = Record<string, unknown>;

@Injectable()
export class CategoriesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findAll(userId: number): Promise<Row[]> {
    const result = await this.db.execute(sql`
      SELECT * FROM categories WHERE user_id = ${userId} ORDER BY type, name
    `);
    return result.rows as Row[];
  }

  async create(userId: number, input: { name: string; type: 'income' | 'expense'; icon?: string | null; color?: string | null }): Promise<Row | undefined> {
    const result = await this.db.execute(sql`
      INSERT INTO categories (user_id, name, type, icon, color, is_default)
      VALUES (${userId}, ${input.name}, ${input.type}, ${input.icon ?? null}, ${input.color ?? null}, false)
      RETURNING *
    `);
    return result.rows[0] as Row | undefined;
  }

  async update(userId: number, id: number, input: { name?: string; icon?: string | null; color?: string | null }): Promise<Row | undefined> {
    const result = await this.db.execute(sql`
      UPDATE categories
      SET name = COALESCE(${input.name ?? null}, name),
          icon = COALESCE(${input.icon ?? null}, icon),
          color = COALESCE(${input.color ?? null}, color)
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING *
    `);
    return result.rows[0] as Row | undefined;
  }

  async delete(userId: number, id: number): Promise<boolean> {
    const result = await this.db.execute(sql`
      DELETE FROM categories WHERE id = ${id} AND user_id = ${userId} RETURNING id
    `);
    return result.rows.length > 0;
  }
}
