import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { SCHEMA_SQL } from '@/database/schema';
import { runMigrations } from '@/database/migrations';
import { seedDefaults } from '@/database/seed';

const DB_NAME = 'pennypilot.db';

let dbInstance: SQLiteDatabase | null = null;

export function nowIso(): string {
  return new Date().toISOString();
}

export async function getDb(): Promise<SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await openDatabaseAsync(DB_NAME);
    await dbInstance.execAsync('PRAGMA foreign_keys = ON;');
  }
  return dbInstance;
}

export async function initDatabase(): Promise<void> {
  const db = await getDb();
  await db.execAsync(SCHEMA_SQL);
  await runMigrations(db);
  await seedDefaults(db);
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    value,
  );
}

export async function clearAllData(): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.execAsync(`
      DELETE FROM transactions;
      DELETE FROM budgets;
      DELETE FROM recurring_transactions;
      DELETE FROM subscriptions;
      DELETE FROM savings_goals;
      DELETE FROM categories;
      DELETE FROM accounts;
      DELETE FROM settings;
    `);
  });
  await seedDefaults(await getDb());
}

export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.closeAsync();
    dbInstance = null;
  }
}
