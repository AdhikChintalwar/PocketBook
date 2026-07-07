import { create } from 'zustand';

import {
  addAccount,
  deleteAccount,
  getAllAccounts,
  updateAccount,
} from '@/database/accountService';
import type { Account } from '@/types';

interface AccountState {
  accounts: Account[];
  loading: boolean;
  loadAccounts: () => Promise<void>;
  add: (name: string, type: string, openingBalance: number, currency: string) => Promise<void>;
  update: (
    id: number,
    name: string,
    type: string,
    openingBalance: number,
    currency: string,
  ) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

export const useAccountStore = create<AccountState>((set) => ({
  accounts: [],
  loading: false,
  loadAccounts: async () => {
    set({ loading: true });
    try {
      const accounts = await getAllAccounts();
      set({ accounts });
    } finally {
      set({ loading: false });
    }
  },
  add: async (name, type, openingBalance, currency) => {
    await addAccount(name, type, openingBalance, currency);
    const accounts = await getAllAccounts();
    set({ accounts });
  },
  update: async (id, name, type, openingBalance, currency) => {
    await updateAccount(id, name, type, openingBalance, currency);
    const accounts = await getAllAccounts();
    set({ accounts });
  },
  remove: async (id) => {
    await deleteAccount(id);
    const accounts = await getAllAccounts();
    set({ accounts });
  },
}));
