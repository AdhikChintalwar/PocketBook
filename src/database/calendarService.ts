import { getDb } from '@/database/db';
import type { TransactionWithDetails } from '@/types';
import { getMonthRange } from '@/utils/dates';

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

export interface DailyExpenseTotal {
  date: string;
  total: number;
}

export async function getDailyExpenseTotals(monthKey: string): Promise<DailyExpenseTotal[]> {
  const db = await getDb();
  const { start, end } = getMonthRange(monthKey);

  return db.getAllAsync<DailyExpenseTotal>(
    `SELECT date, COALESCE(SUM(amount), 0) AS total
     FROM transactions
     WHERE type = 'expense' AND date >= ? AND date <= ?
     GROUP BY date`,
    start,
    end,
  );
}

export async function getTransactionsForDate(date: string): Promise<TransactionWithDetails[]> {
  const db = await getDb();
  return db.getAllAsync<TransactionWithDetails>(
    `${TRANSACTION_SELECT} WHERE t.date = ? ORDER BY t.id DESC`,
    date,
  );
}
