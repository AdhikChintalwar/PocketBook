import { getDb, nowIso } from '@/database/db';
import type { Budget, BudgetWithCategory } from '@/types';
import { getMonthRange } from '@/utils/dates';

export async function getBudgetsForMonth(monthKey: string): Promise<Budget[]> {
  const db = await getDb();
  return db.getAllAsync<Budget>(
    'SELECT * FROM budgets WHERE month = ? ORDER BY category_id IS NOT NULL, category_id ASC',
    monthKey,
  );
}

export async function getBudgetsWithSpending(monthKey: string): Promise<BudgetWithCategory[]> {
  const db = await getDb();
  const { start, end } = getMonthRange(monthKey);

  const rows = await db.getAllAsync<BudgetWithCategory>(
    `SELECT
      b.*,
      c.name AS category_name,
      c.color AS category_color,
      COALESCE((
        SELECT SUM(t.amount)
        FROM transactions t
        WHERE t.type = 'expense'
          AND t.date >= ?
          AND t.date <= ?
          AND (
            (b.category_id IS NULL)
            OR (b.category_id IS NOT NULL AND t.category_id = b.category_id)
          )
      ), 0) AS spent
    FROM budgets b
    LEFT JOIN categories c ON c.id = b.category_id
    WHERE b.month = ?
    ORDER BY b.category_id IS NOT NULL, b.category_id ASC`,
    start,
    end,
    monthKey,
  );

  return rows;
}

export async function getTotalBudgetForMonth(monthKey: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ amount: number | null }>(
    'SELECT amount FROM budgets WHERE month = ? AND category_id IS NULL LIMIT 1',
    monthKey,
  );
  return row?.amount ?? 0;
}

export async function setTotalBudget(monthKey: string, amount: number): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM budgets WHERE month = ? AND category_id IS NULL',
    monthKey,
  );

  if (existing) {
    await db.runAsync(
      'UPDATE budgets SET amount = ?, updated_at = ? WHERE id = ?',
      amount,
      now,
      existing.id,
    );
  } else {
    await db.runAsync(
      `INSERT INTO budgets (category_id, month, amount, created_at, updated_at)
       VALUES (NULL, ?, ?, ?, ?)`,
      monthKey,
      amount,
      now,
      now,
    );
  }
}

export async function setCategoryBudget(
  monthKey: string,
  categoryId: number,
  amount: number,
): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM budgets WHERE month = ? AND category_id = ?',
    monthKey,
    categoryId,
  );

  if (existing) {
    await db.runAsync(
      'UPDATE budgets SET amount = ?, updated_at = ? WHERE id = ?',
      amount,
      now,
      existing.id,
    );
  } else {
    await db.runAsync(
      `INSERT INTO budgets (category_id, month, amount, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      categoryId,
      monthKey,
      amount,
      now,
      now,
    );
  }
}

export async function deleteBudget(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM budgets WHERE id = ?', id);
}

export async function getMonthExpenseTotal(monthKey: string): Promise<number> {
  const db = await getDb();
  const { start, end } = getMonthRange(monthKey);
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM transactions
     WHERE type = 'expense' AND date >= ? AND date <= ?`,
    start,
    end,
  );
  return row?.total ?? 0;
}
