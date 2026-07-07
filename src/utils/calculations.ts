import type { BudgetWithCategory, CategorySpending, MonthlySummary } from '@/types';

export function computeNet(income: number, expenses: number): number {
  return income - expenses;
}

export function budgetProgress(spent: number, budget: number): number {
  if (budget <= 0) return 0;
  return Math.min(spent / budget, 1.5);
}

export function budgetStatus(spent: number, budget: number): 'normal' | 'warning' | 'over' {
  if (budget <= 0) return 'normal';
  const ratio = spent / budget;
  if (ratio > 1) return 'over';
  if (ratio >= 0.8) return 'warning';
  return 'normal';
}

export function getTopCategory(spending: CategorySpending[]): CategorySpending | null {
  if (spending.length === 0) return null;
  return spending.reduce((top, item) => (item.amount > top.amount ? item : top));
}

export function sumCategorySpending(spending: CategorySpending[]): number {
  return spending.reduce((sum, item) => sum + item.amount, 0);
}

export function enrichMonthlySummary(income: number, expenses: number): MonthlySummary {
  return {
    income,
    expenses,
    net: computeNet(income, expenses),
  };
}

export function remainingBudget(totalBudget: number, spent: number): number {
  return totalBudget - spent;
}

export function mapBudgetsWithSpending(
  budgets: BudgetWithCategory[],
): BudgetWithCategory[] {
  return budgets.map((b) => ({
    ...b,
    spent: b.spent ?? 0,
  }));
}
