import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { defaultCategories } from './default-categories.js';
import { categories, schema, users } from '../database/schema.js';

type Database = NodePgDatabase<typeof schema>;

@Injectable()
export class AuthRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    currency: string;
  }): Promise<{ id: number; name: string; email: string; currency: string | null; created_at: Date | null }> {
    return this.db.transaction(async (transaction) => {
      const [user] = await transaction
        .insert(users)
        .values(input)
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          currency: users.currency,
          created_at: users.createdAt,
        });
      if (!user) throw new Error('User insert returned no row');
      await transaction.insert(categories).values(
        defaultCategories.map((category) => ({ ...category, userId: user.id })),
      );
      return user;
    });
  }

  findByEmail(email: string): Promise<Array<typeof users.$inferSelect>> {
    return this.db.select().from(users).where(eq(users.email, email)).limit(1);
  }

  findById(id: number): Promise<Array<{ id: number; name: string; email: string; currency: string | null; created_at: Date | null }>> {
    return this.db
      .select({ id: users.id, name: users.name, email: users.email, currency: users.currency, created_at: users.createdAt })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
  }
}
