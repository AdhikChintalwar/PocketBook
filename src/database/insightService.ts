import { getDb, nowIso } from '@/database/db';
import { getMonthlySummary, getCategorySpending, getAverageDailySpend } from '@/database/reportService';
import type { SmartInsight } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { getMonthRange, shiftMonth } from '@/utils/dates';

export async function getSmartInsights(
  monthKey: string,
  currency = 'USD',
): Promise<SmartInsight[]> {
  const db = await getDb();
  const prevMonth = shiftMonth(monthKey, -1);
  const [current, previous, categories, avgDaily] = await Promise.all([
    getMonthlySummary(monthKey),
    getMonthlySummary(prevMonth),
    getCategorySpending(monthKey),
    getAverageDailySpend(monthKey),
  ]);

  const insights: SmartInsight[] = [];

  if (previous.expenses > 0) {
    const change = ((current.expenses - previous.expenses) / previous.expenses) * 100;
    const direction = change > 0 ? 'more' : 'less';
    insights.push({
      id: 'spending-change',
      title: 'Spending vs last month',
      description: `You spent ${Math.abs(change).toFixed(0)}% ${direction} than last month (${formatCurrency(Math.abs(current.expenses - previous.expenses), currency)}).`,
      tone: change > 0 ? 'negative' : 'positive',
    });
  } else if (current.expenses > 0) {
    insights.push({
      id: 'spending-change',
      title: 'Spending vs last month',
      description: `You spent ${formatCurrency(current.expenses, currency)} this month with no spending last month.`,
      tone: 'neutral',
    });
  }

  const topCategory = categories[0];
  if (topCategory) {
    insights.push({
      id: 'top-category',
      title: 'Top spending category',
      description: `${topCategory.category_name} leads at ${formatCurrency(topCategory.amount, currency)}.`,
      tone: 'neutral',
    });
  }

  const { start, end } = getMonthRange(monthKey);
  const dayRow = await db.getFirstAsync<{ date: string; total: number }>(
    `SELECT date, SUM(amount) as total FROM transactions
     WHERE type = 'expense' AND date >= ? AND date <= ?
     GROUP BY date ORDER BY total DESC LIMIT 1`,
    start,
    end,
  );
  if (dayRow) {
    insights.push({
      id: 'highest-day',
      title: 'Highest spending day',
      description: `${dayRow.date}: ${formatCurrency(dayRow.total, currency)} spent.`,
      tone: 'neutral',
    });
  }

  insights.push({
    id: 'avg-daily',
    title: 'Average daily spending',
    description: `${formatCurrency(avgDaily, currency)} per day this month.`,
    tone: 'neutral',
  });

  if (current.income > 0) {
    const savingsRate = ((current.income - current.expenses) / current.income) * 100;
    insights.push({
      id: 'savings-rate',
      title: 'Savings rate',
      description: `${savingsRate.toFixed(0)}% of income saved (${formatCurrency(current.net, currency, { showSign: true })}).`,
      tone: savingsRate >= 0 ? 'positive' : 'negative',
    });
  }

  insights.push({
    id: 'income-expense',
    title: 'Income vs expenses',
    description: `Income ${formatCurrency(current.income, currency)} · Expenses ${formatCurrency(current.expenses, currency)} · Net ${formatCurrency(current.net, currency, { showSign: true })}.`,
    tone: current.net >= 0 ? 'positive' : 'negative',
  });

  return insights;
}
