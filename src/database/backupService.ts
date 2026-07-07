import { getDb, nowIso } from '@/database/db';
import { seedDefaults } from '@/database/seed';
import type {
  Account,
  BackupPayload,
  Budget,
  Category,
  RecurringTransaction,
  SavingsGoal,
  Subscription,
  Transaction,
} from '@/types';

const BACKUP_VERSION = 1;

export async function exportBackupData(): Promise<BackupPayload> {
  const db = await getDb();
  const [
    settings,
    accounts,
    categories,
    transactions,
    budgets,
    recurring_transactions,
    subscriptions,
    savings_goals,
  ] = await Promise.all([
    db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings'),
    db.getAllAsync<Account>('SELECT * FROM accounts'),
    db.getAllAsync<Category>('SELECT * FROM categories'),
    db.getAllAsync<Transaction>('SELECT * FROM transactions'),
    db.getAllAsync<Budget>('SELECT * FROM budgets'),
    db.getAllAsync<RecurringTransaction>('SELECT * FROM recurring_transactions'),
    db.getAllAsync<Subscription>('SELECT * FROM subscriptions'),
    db.getAllAsync<SavingsGoal>('SELECT * FROM savings_goals'),
  ]);

  return {
    version: BACKUP_VERSION,
    exported_at: nowIso(),
    settings,
    accounts,
    categories,
    transactions,
    budgets,
    recurring_transactions,
    subscriptions,
    savings_goals,
  };
}

export function validateBackup(data: unknown): data is BackupPayload {
  if (!data || typeof data !== 'object') return false;
  const b = data as BackupPayload;
  return (
    b.version === BACKUP_VERSION &&
    typeof b.exported_at === 'string' &&
    Array.isArray(b.settings) &&
    Array.isArray(b.accounts) &&
    Array.isArray(b.categories) &&
    Array.isArray(b.transactions) &&
    Array.isArray(b.budgets) &&
    Array.isArray(b.recurring_transactions) &&
    Array.isArray(b.subscriptions) &&
    Array.isArray(b.savings_goals)
  );
}

export async function importBackupData(payload: BackupPayload): Promise<void> {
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

    for (const row of payload.settings) {
      await txn.runAsync('INSERT INTO settings (key, value) VALUES (?, ?)', row.key, row.value);
    }
    for (const row of payload.accounts) {
      await txn.runAsync(
        `INSERT INTO accounts (id, name, type, opening_balance, current_balance, currency, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        row.id,
        row.name,
        row.type,
        row.opening_balance,
        row.current_balance,
        row.currency,
        row.created_at,
        row.updated_at,
      );
    }
    for (const row of payload.categories) {
      await txn.runAsync(
        `INSERT INTO categories (id, name, type, icon, color, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        row.id,
        row.name,
        row.type,
        row.icon,
        row.color,
        row.created_at,
        row.updated_at,
      );
    }
    for (const row of payload.transactions) {
      await txn.runAsync(
        `INSERT INTO transactions (id, type, amount, category_id, account_id, date, note, receipt_image_uri, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        row.id,
        row.type,
        row.amount,
        row.category_id,
        row.account_id,
        row.date,
        row.note,
        row.receipt_image_uri ?? null,
        row.created_at,
        row.updated_at,
      );
    }
    for (const row of payload.budgets) {
      await txn.runAsync(
        `INSERT INTO budgets (id, category_id, month, amount, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        row.id,
        row.category_id,
        row.month,
        row.amount,
        row.created_at,
        row.updated_at,
      );
    }
    for (const row of payload.recurring_transactions) {
      await txn.runAsync(
        `INSERT INTO recurring_transactions
         (id, type, amount, category_id, account_id, note, frequency, next_due_date, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        row.id,
        row.type,
        row.amount,
        row.category_id,
        row.account_id,
        row.note,
        row.frequency,
        row.next_due_date,
        row.is_active,
        row.created_at,
        row.updated_at,
      );
    }
    for (const row of payload.subscriptions) {
      await txn.runAsync(
        `INSERT INTO subscriptions
         (id, name, amount, category_id, account_id, billing_cycle, next_payment_date, note, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        row.id,
        row.name,
        row.amount,
        row.category_id,
        row.account_id,
        row.billing_cycle,
        row.next_payment_date,
        row.note,
        row.is_active,
        row.created_at,
        row.updated_at,
      );
    }
    for (const row of payload.savings_goals) {
      await txn.runAsync(
        `INSERT INTO savings_goals (id, name, target_amount, current_amount, target_date, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        row.id,
        row.name,
        row.target_amount,
        row.current_amount,
        row.target_date,
        row.note,
        row.created_at,
        row.updated_at,
      );
    }
  });

  const hasSeeded = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'hasSeededDefaults'",
  );
  if (!hasSeeded) {
    await seedDefaults(db);
  }
}
