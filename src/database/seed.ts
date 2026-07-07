import type { SQLiteDatabase } from 'expo-sqlite';

import { getSetting, nowIso, setSetting } from '@/database/db';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
} from '@/utils/icons';

export async function seedDefaults(db: SQLiteDatabase): Promise<void> {
  const hasSeeded = await getSetting('hasSeededDefaults');
  if (hasSeeded === 'true') {
    return;
  }

  const now = nowIso();

  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const account of DEFAULT_ACCOUNTS) {
      await txn.runAsync(
        `INSERT INTO accounts (name, type, opening_balance, current_balance, currency, created_at, updated_at)
         VALUES (?, ?, 0, 0, 'USD', ?, ?)`,
        account.name,
        account.type,
        now,
        now,
      );
    }

    for (const category of DEFAULT_EXPENSE_CATEGORIES) {
      await txn.runAsync(
        `INSERT INTO categories (name, type, icon, color, created_at, updated_at)
         VALUES (?, 'expense', ?, ?, ?, ?)`,
        category.name,
        category.icon,
        category.color,
        now,
        now,
      );
    }

    for (const category of DEFAULT_INCOME_CATEGORIES) {
      await txn.runAsync(
        `INSERT INTO categories (name, type, icon, color, created_at, updated_at)
         VALUES (?, 'income', ?, ?, ?, ?)`,
        category.name,
        category.icon,
        category.color,
        now,
        now,
      );
    }
  });

  await setSetting('hasSeededDefaults', 'true');
  await setSetting('currency', 'USD');
}
