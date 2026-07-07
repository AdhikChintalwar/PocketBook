import { getDb } from '@/database/db';
import type { CategorySpending, MonthExpense, MonthlySummary, TransactionWithDetails } from '@/types';
import { formatShortMonth, getCurrentMonthKey, getMonthRange, shiftMonth } from '@/utils/dates';

export async function getMonthlySummary(monthKey: string): Promise<MonthlySummary> {
  const db = await getDb();
  const { start, end } = getMonthRange(monthKey);

  const incomeRow = await db.getFirstAsync<{ total: number | null }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM transactions
     WHERE type = 'income' AND date >= ? AND date <= ?`,
    start,
    end,
  );

  const expenseRow = await db.getFirstAsync<{ total: number | null }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM transactions
     WHERE type = 'expense' AND date >= ? AND date <= ?`,
    start,
    end,
  );

  const income = incomeRow?.total ?? 0;
  const expenses = expenseRow?.total ?? 0;

  return {
    income,
    expenses,
    net: income - expenses,
  };
}

export async function getCategorySpending(monthKey: string): Promise<CategorySpending[]> {
  const db = await getDb();
  const { start, end } = getMonthRange(monthKey);

  return db.getAllAsync<CategorySpending>(
    `SELECT
      c.id AS category_id,
      c.name AS category_name,
      c.icon AS category_icon,
      c.color AS category_color,
      COALESCE(SUM(t.amount), 0) AS amount
    FROM categories c
    LEFT JOIN transactions t ON t.category_id = c.id
      AND t.type = 'expense'
      AND t.date >= ?
      AND t.date <= ?
    WHERE c.type = 'expense'
    GROUP BY c.id
    HAVING amount > 0
    ORDER BY amount DESC`,
    start,
    end,
  );
}

export async function getLast6MonthsExpenses(): Promise<MonthExpense[]> {
  const currentMonth = getCurrentMonthKey();
  const months: MonthExpense[] = [];

  for (let i = 5; i >= 0; i--) {
    const monthKey = shiftMonth(currentMonth, -i);
    const { start, end } = getMonthRange(monthKey);
    const db = await getDb();
    const row = await db.getFirstAsync<{ total: number | null }>(
      `SELECT COALESCE(SUM(amount), 0) as total FROM transactions
       WHERE type = 'expense' AND date >= ? AND date <= ?`,
      start,
      end,
    );
    months.push({
      month: monthKey,
      label: formatShortMonth(monthKey),
      amount: row?.total ?? 0,
    });
  }

  return months;
}

export async function getAverageDailySpend(monthKey: string): Promise<number> {
  const db = await getDb();
  const { start, end } = getMonthRange(monthKey);
  const expenseRow = await db.getFirstAsync<{ total: number | null }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM transactions
     WHERE type = 'expense' AND date >= ? AND date <= ?`,
    start,
    end,
  );
  const total = expenseRow?.total ?? 0;
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  return daysInMonth > 0 ? total / daysInMonth : 0;
}

export async function getHighestTransaction(
  monthKey: string,
): Promise<TransactionWithDetails | null> {
  const db = await getDb();
  const { start, end } = getMonthRange(monthKey);

  return db.getFirstAsync<TransactionWithDetails>(
    `SELECT
      t.*,
      c.name AS category_name,
      c.icon AS category_icon,
      c.color AS category_color,
      a.name AS account_name
    FROM transactions t
    JOIN categories c ON c.id = t.category_id
    JOIN accounts a ON a.id = t.account_id
    WHERE t.type = 'expense' AND t.date >= ? AND t.date <= ?
    ORDER BY t.amount DESC
    LIMIT 1`,
    start,
    end,
  );
}
