import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';

export type TransactionType = 'income' | 'expense';
export type BudgetPeriod = 'monthly' | 'weekly';
export type InsightType = 'monthly_summary' | 'budget_alert' | 'savings_tips';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  currency: varchar('currency', { length: 3 }).default('USD'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 50 }).notNull(),
    type: varchar('type', { length: 10 }).$type<TransactionType>().notNull(),
    icon: varchar('icon', { length: 50 }),
    color: varchar('color', { length: 7 }),
    isDefault: boolean('is_default').default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    check('categories_type_check', sql`${table.type} IN ('income', 'expense')`),
    unique('categories_user_name_type_key').on(table.userId, table.name, table.type),
  ],
);

export const transactions = pgTable(
  'transactions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    type: varchar('type', { length: 10 }).$type<TransactionType>().notNull(),
    description: varchar('description', { length: 255 }),
    notes: text('notes'),
    transactionDate: date('transaction_date', { mode: 'string' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    check('transactions_amount_check', sql`${table.amount} > 0`),
    check('transactions_type_check', sql`${table.type} IN ('income', 'expense')`),
    index('idx_txn_user_date').on(table.userId, table.transactionDate),
    index('idx_txn_category').on(table.categoryId),
  ],
);

export const budgets = pgTable(
  'budgets',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    period: varchar('period', { length: 10 }).$type<BudgetPeriod>().notNull().default('monthly'),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    check('budgets_amount_check', sql`${table.amount} > 0`),
    check('budgets_period_check', sql`${table.period} IN ('monthly', 'weekly')`),
    unique('budgets_user_category_period_key').on(table.userId, table.categoryId, table.period),
  ],
);

export const aiInsights = pgTable(
  'ai_insights',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    insightType: varchar('insight_type', { length: 50 }).$type<InsightType>().notNull(),
    periodStart: date('period_start', { mode: 'string' }),
    periodEnd: date('period_end', { mode: 'string' }),
    contentJson: jsonb('content_json').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [index('idx_insights_user_created').on(table.userId, table.createdAt)],
);

export const schema = { users, categories, transactions, budgets, aiInsights };
export type DatabaseSchema = typeof schema;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Budget = typeof budgets.$inferSelect;
export type AiInsight = typeof aiInsights.$inferSelect;
