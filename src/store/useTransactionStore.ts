import { create } from 'zustand';

import {
  addTransaction,
  deleteTransaction,
  getAllTransactions,
  getFilteredTransactions,
  getRecentTransactions,
  getTransactionById,
  queryTransactions,
  searchTransactions,
  updateTransaction,
  type CreateTransactionInput,
} from '@/database/transactionService';
import type { TransactionFilters, TransactionType, TransactionWithDetails } from '@/types';

interface TransactionState {
  transactions: TransactionWithDetails[];
  recentTransactions: TransactionWithDetails[];
  loading: boolean;
  loadTransactions: () => Promise<void>;
  loadRecentTransactions: (limit?: number) => Promise<void>;
  loadFiltered: (filter: 'all' | TransactionType) => Promise<void>;
  search: (query: string, filter: 'all' | TransactionType) => Promise<void>;
  loadWithFilters: (filters: TransactionFilters) => Promise<void>;
  getById: (id: number) => Promise<TransactionWithDetails | null>;
  add: (input: CreateTransactionInput) => Promise<number>;
  update: (id: number, input: CreateTransactionInput) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

export const useTransactionStore = create<TransactionState>((set) => ({
  transactions: [],
  recentTransactions: [],
  loading: false,
  loadTransactions: async () => {
    set({ loading: true });
    try {
      const transactions = await getAllTransactions();
      set({ transactions });
    } finally {
      set({ loading: false });
    }
  },
  loadRecentTransactions: async (limit = 5) => {
    const recentTransactions = await getRecentTransactions(limit);
    set({ recentTransactions });
  },
  loadFiltered: async (filter) => {
    set({ loading: true });
    try {
      const transactions = await getFilteredTransactions(filter);
      set({ transactions });
    } finally {
      set({ loading: false });
    }
  },
  search: async (query, filter) => {
    set({ loading: true });
    try {
      const transactions =
        query.trim().length > 0
          ? await searchTransactions(query, filter)
          : await getFilteredTransactions(filter);
      set({ transactions });
    } finally {
      set({ loading: false });
    }
  },
  loadWithFilters: async (filters) => {
    set({ loading: true });
    try {
      const transactions = await queryTransactions(filters);
      set({ transactions });
    } finally {
      set({ loading: false });
    }
  },
  getById: (id) => getTransactionById(id),
  add: async (input) => {
    const id = await addTransaction(input);
    return id;
  },
  update: async (id, input) => {
    await updateTransaction(id, input);
  },
  remove: async (id) => {
    await deleteTransaction(id);
  },
}));
