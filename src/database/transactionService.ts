import { getBalanceDelta } from '@/database/accountService';
import { getDb, nowIso } from '@/database/db';
import type { Transaction, TransactionFilters, TransactionType, TransactionWithDetails } from '@/types';
import { deleteReceiptFile } from '@/utils/receiptStorage';

const TRANSACTION_SELECT = `
  SELECT
    t.*,
    c.name AS category_name,
    c.icon AS category_icon,
    c.color AS category_color,
    a.name AS account_name
  FROM transactions t
  JOIN categories c ON c.id = t.category_id
  JOIN accounts a ON a.id = t.account_id
`;

export async function getAllTransactions(): Promise<TransactionWithDetails[]> {
  const db = await getDb();
  return db.getAllAsync<TransactionWithDetails>(
    `${TRANSACTION_SELECT} ORDER BY t.date DESC, t.id DESC`,
  );
}

export async function getRecentTransactions(limit = 5): Promise<TransactionWithDetails[]> {
  const db = await getDb();
  return db.getAllAsync<TransactionWithDetails>(
    `${TRANSACTION_SELECT} ORDER BY t.date DESC, t.id DESC LIMIT ?`,
    limit,
  );
}

export async function getTransactionById(id: number): Promise<TransactionWithDetails | null> {
  const db = await getDb();
  return db.getFirstAsync<TransactionWithDetails>(
    `${TRANSACTION_SELECT} WHERE t.id = ?`,
    id,
  );
}

export async function getTransactionsForMonth(monthKey: string): Promise<TransactionWithDetails[]> {
  const db = await getDb();
  return db.getAllAsync<TransactionWithDetails>(
    `${TRANSACTION_SELECT} WHERE strftime('%Y-%m', t.date) = ? ORDER BY t.date DESC, t.id DESC`,
    monthKey,
  );
}

export async function searchTransactions(
  query: string,
  typeFilter: 'all' | TransactionType,
): Promise<TransactionWithDetails[]> {
  const db = await getDb();
  const likeQuery = `%${query.trim()}%`;
  let sql = `${TRANSACTION_SELECT} WHERE (c.name LIKE ? OR a.name LIKE ? OR IFNULL(t.note, '') LIKE ?)`;
  const params: (string | TransactionType)[] = [likeQuery, likeQuery, likeQuery];

  if (typeFilter !== 'all') {
    sql += ' AND t.type = ?';
    params.push(typeFilter);
  }

  sql += ' ORDER BY t.date DESC, t.id DESC';
  return db.getAllAsync<TransactionWithDetails>(sql, ...params);
}

export async function getFilteredTransactions(
  typeFilter: 'all' | TransactionType,
): Promise<TransactionWithDetails[]> {
  if (typeFilter === 'all') {
    return getAllTransactions();
  }
  const db = await getDb();
  return db.getAllAsync<TransactionWithDetails>(
    `${TRANSACTION_SELECT} WHERE t.type = ? ORDER BY t.date DESC, t.id DESC`,
    typeFilter,
  );
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  category_id: number;
  account_id: number;
  date: string;
  note?: string | null;
  receipt_image_uri?: string | null;
}

export async function findDuplicateTransaction(
  input: CreateTransactionInput,
): Promise<Transaction | null> {
  const db = await getDb();
  return db.getFirstAsync<Transaction>(
    `SELECT * FROM transactions
     WHERE type = ? AND amount = ? AND category_id = ? AND account_id = ? AND date = ?
     LIMIT 1`,
    input.type,
    input.amount,
    input.category_id,
    input.account_id,
    input.date,
  );
}

export async function queryTransactions(
  filters: TransactionFilters,
): Promise<TransactionWithDetails[]> {
  const db = await getDb();
  let sql = `${TRANSACTION_SELECT} WHERE 1=1`;
  const params: (string | number)[] = [];

  const query = filters.query?.trim();
  if (query) {
    const likeQuery = `%${query}%`;
    sql += ' AND (c.name LIKE ? OR a.name LIKE ? OR IFNULL(t.note, \'\') LIKE ?)';
    params.push(likeQuery, likeQuery, likeQuery);
  }

  const typeFilter = filters.type ?? 'all';
  if (typeFilter !== 'all') {
    sql += ' AND t.type = ?';
    params.push(typeFilter);
  }

  if (filters.dateFrom) {
    sql += ' AND t.date >= ?';
    params.push(filters.dateFrom);
  }

  if (filters.dateTo) {
    sql += ' AND t.date <= ?';
    params.push(filters.dateTo);
  }

  if (filters.categoryId != null) {
    sql += ' AND t.category_id = ?';
    params.push(filters.categoryId);
  }

  if (filters.accountId != null) {
    sql += ' AND t.account_id = ?';
    params.push(filters.accountId);
  }

  if (filters.amountMin != null && !isNaN(filters.amountMin)) {
    sql += ' AND t.amount >= ?';
    params.push(filters.amountMin);
  }

  if (filters.amountMax != null && !isNaN(filters.amountMax)) {
    sql += ' AND t.amount <= ?';
    params.push(filters.amountMax);
  }

  sql += ' ORDER BY t.date DESC, t.id DESC';
  return db.getAllAsync<TransactionWithDetails>(sql, ...params);
}

export async function addTransaction(input: CreateTransactionInput): Promise<number> {
  const db = await getDb();
  const now = nowIso();
  let newId = 0;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const result = await txn.runAsync(
      `INSERT INTO transactions (type, amount, category_id, account_id, date, note, receipt_image_uri, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.type,
      input.amount,
      input.category_id,
      input.account_id,
      input.date,
      input.note ?? null,
      input.receipt_image_uri ?? null,
      now,
      now,
    );
    newId = result.lastInsertRowId;
    const delta = getBalanceDelta(input.type, input.amount);
    await txn.runAsync(
      'UPDATE accounts SET current_balance = current_balance + ?, updated_at = ? WHERE id = ?',
      delta,
      now,
      input.account_id,
    );
  });

  return newId;
}

export async function updateTransaction(
  id: number,
  input: CreateTransactionInput,
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<Transaction>(
    'SELECT * FROM transactions WHERE id = ?',
    id,
  );
  if (!existing) throw new Error('Transaction not found');

  const now = nowIso();

  await db.withExclusiveTransactionAsync(async (txn) => {
    const reverseDelta = -getBalanceDelta(existing.type, existing.amount);
    await txn.runAsync(
      'UPDATE accounts SET current_balance = current_balance + ?, updated_at = ? WHERE id = ?',
      reverseDelta,
      now,
      existing.account_id,
    );

    await txn.runAsync(
      `UPDATE transactions SET type = ?, amount = ?, category_id = ?, account_id = ?, date = ?, note = ?, receipt_image_uri = ?, updated_at = ?
       WHERE id = ?`,
      input.type,
      input.amount,
      input.category_id,
      input.account_id,
      input.date,
      input.note ?? null,
      input.receipt_image_uri ?? null,
      now,
      id,
    );

    const applyDelta = getBalanceDelta(input.type, input.amount);
    await txn.runAsync(
      'UPDATE accounts SET current_balance = current_balance + ?, updated_at = ? WHERE id = ?',
      applyDelta,
      now,
      input.account_id,
    );
  });

  if (existing.receipt_image_uri && existing.receipt_image_uri !== input.receipt_image_uri) {
    await deleteReceiptFile(existing.receipt_image_uri);
  }
}

export async function deleteTransaction(id: number): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<Transaction>(
    'SELECT * FROM transactions WHERE id = ?',
    id,
  );
  if (!existing) throw new Error('Transaction not found');

  const now = nowIso();
  const reverseDelta = -getBalanceDelta(existing.type, existing.amount);

  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      'UPDATE accounts SET current_balance = current_balance + ?, updated_at = ? WHERE id = ?',
      reverseDelta,
      now,
      existing.account_id,
    );
    await txn.runAsync('DELETE FROM transactions WHERE id = ?', id);
  });

  await deleteReceiptFile(existing.receipt_image_uri);
}