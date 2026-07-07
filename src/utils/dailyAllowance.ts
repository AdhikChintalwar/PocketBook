import { endOfMonth } from 'date-fns';

import { getTotalBudgetForMonth, getMonthExpenseTotal } from '@/database/budgetService';
import { getMonthlySummary } from '@/database/reportService';
import { getCurrentMonthKey } from '@/utils/dates';

export interface DailyAllowanceResult {
  dailyAmount: number;
  isOverBudget: boolean;
  overBy: number;
  daysRemaining: number;
  source: 'budget' | 'net';
}

export function getDaysRemainingInMonth(monthKey?: string): number {
  const today = new Date();
  const key = monthKey ?? getCurrentMonthKey();
  const [year, month] = key.split('-').map(Number);
  const lastDay = endOfMonth(new Date(year, month - 1, 1)).getDate();

  if (key !== getCurrentMonthKey()) {
    return lastDay;
  }

  return Math.max(lastDay - today.getDate() + 1, 1);
}

export async function getDailyAllowance(monthKey: string): Promise<DailyAllowanceResult> {
  const daysRemaining = getDaysRemainingInMonth(monthKey);
  const totalBudget = await getTotalBudgetForMonth(monthKey);
  const monthSpent = await getMonthExpenseTotal(monthKey);

  if (totalBudget > 0) {
    const remaining = totalBudget - monthSpent;
    if (remaining < 0) {
      return {
        dailyAmount: 0,
        isOverBudget: true,
        overBy: Math.abs(remaining),
        daysRemaining,
        source: 'budget',
      };
    }
    return {
      dailyAmount: remaining / daysRemaining,
      isOverBudget: false,
      overBy: 0,
      daysRemaining,
      source: 'budget',
    };
  }

  const summary = await getMonthlySummary(monthKey);
  const netRemaining = summary.net;

  if (netRemaining < 0) {
    return {
      dailyAmount: 0,
      isOverBudget: true,
      overBy: Math.abs(netRemaining),
      daysRemaining,
      source: 'net',
    };
  }

  return {
    dailyAmount: netRemaining / daysRemaining,
    isOverBudget: false,
    overBy: 0,
    daysRemaining,
    source: 'net',
  };
}
