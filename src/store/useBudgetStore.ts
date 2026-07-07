import { create } from 'zustand';

import {
  getBudgetsWithSpending,
  getTotalBudgetForMonth,
  setCategoryBudget,
  setTotalBudget,
} from '@/database/budgetService';
import type { BudgetWithCategory } from '@/types';

interface BudgetState {
  budgets: BudgetWithCategory[];
  totalBudget: number;
  loading: boolean;
  loadBudgets: (monthKey: string) => Promise<void>;
  setTotal: (monthKey: string, amount: number) => Promise<void>;
  setCategory: (monthKey: string, categoryId: number, amount: number) => Promise<void>;
}

export const useBudgetStore = create<BudgetState>((set) => ({
  budgets: [],
  totalBudget: 0,
  loading: false,
  loadBudgets: async (monthKey) => {
    set({ loading: true });
    try {
      const [budgets, totalBudget] = await Promise.all([
        getBudgetsWithSpending(monthKey),
        getTotalBudgetForMonth(monthKey),
      ]);
      set({ budgets, totalBudget });
    } finally {
      set({ loading: false });
    }
  },
  setTotal: async (monthKey, amount) => {
    await setTotalBudget(monthKey, amount);
    const [budgets, totalBudget] = await Promise.all([
      getBudgetsWithSpending(monthKey),
      getTotalBudgetForMonth(monthKey),
    ]);
    set({ budgets, totalBudget });
  },
  setCategory: async (monthKey, categoryId, amount) => {
    await setCategoryBudget(monthKey, categoryId, amount);
    const budgets = await getBudgetsWithSpending(monthKey);
    set({ budgets });
  },
}));
