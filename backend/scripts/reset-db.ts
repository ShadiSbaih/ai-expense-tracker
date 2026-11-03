import 'dotenv/config';
import { Client } from 'pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');
if (process.env.NODE_ENV === 'production') throw new Error('Refusing to reset a production database');

const database = new URL(databaseUrl);
if (!['localhost', '127.0.0.1', '::1'].includes(database.hostname)) {
  throw new Error('db:reset only works with a PostgreSQL database on this machine');
}

const client = new Client({ connectionString: databaseUrl });
async function resetDatabase(): Promise<void> {
  await client.connect();
  try {
    await client.query('DROP TABLE IF EXISTS ai_insights, budgets, transactions, categories, users CASCADE');
    await client.query('DROP SCHEMA IF EXISTS drizzle CASCADE');
    console.log('Cleared Expense Tracker schema in local database "' + database.pathname.slice(1) + '".');
  } finally {
    await client.end();
  }
}

void resetDatabase().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
