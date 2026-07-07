import { getDb, nowIso } from '@/database/db';
import type { Account } from '@/types';

export async function getAllAccounts(): Promise<Account[]> {
  const db = await getDb();
  return db.getAllAsync<Account>('SELECT * FROM accounts ORDER BY name ASC');
}

export async function getAccountById(id: number): Promise<Account | null> {
  const db = await getDb();
  return db.getFirstAsync<Account>('SELECT * FROM accounts WHERE id = ?', id);
}

export async function addAccount(
  name: string,
  type: string,
  openingBalance: number,
  currency: string,
): Promise<number> {
  const db = await getDb();
  const now = nowIso();
  const result = await db.runAsync(
    `INSERT INTO accounts (name, type, opening_balance, current_balance, currency, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    name,
    type,
    openingBalance,
    openingBalance,
    currency,
    now,
    now,
  );
  return result.lastInsertRowId;
}

export async function updateAccount(
  id: number,
  name: string,
  type: string,
  openingBalance: number,
  currency: string,
): Promise<void> {
  const db = await getDb();
  const account = await getAccountById(id);
  if (!account) throw new Error('Account not found');

  const balanceDelta = openingBalance - account.opening_balance;
  const newCurrentBalance = account.current_balance + balanceDelta;
  const now = nowIso();

  await db.runAsync(
    `UPDATE accounts SET name = ?, type = ?, opening_balance = ?, current_balance = ?, currency = ?, updated_at = ?
     WHERE id = ?`,
    name,
    type,
    openingBalance,
    newCurrentBalance,
    currency,
    now,
    id,
  );
}

export async function deleteAccount(id: number): Promise<void> {
  const db = await getDb();
  const count = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM transactions WHERE account_id = ?',
    id,
  );
  if ((count?.count ?? 0) > 0) {
    throw new Error('Cannot delete account with existing transactions');
  }
  await db.runAsync('DELETE FROM accounts WHERE id = ?', id);
}

export async function applyBalanceDelta(accountId: number, delta: number): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    'UPDATE accounts SET current_balance = current_balance + ?, updated_at = ? WHERE id = ?',
    delta,
    now,
    accountId,
  );
}

export function getBalanceDelta(type: 'income' | 'expense', amount: number): number {
  return type === 'income' ? amount : -amount;
}

export async function getTransactionCountForAccount(accountId: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM transactions WHERE account_id = ?',
    accountId,
  );
  return row?.count ?? 0;
}
