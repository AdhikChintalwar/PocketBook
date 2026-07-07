import { create } from 'zustand';

import {
  DEFAULT_QUICK_AMOUNTS,
  parseQuickAmountsJson,
  QUICK_AMOUNTS_SETTING_KEY,
  serializeQuickAmounts,
} from '@/constants/quickAmounts';
import { getSetting, setSetting } from '@/database/db';

interface AppState {
  isDbReady: boolean;
  currency: string;
  appLockEnabled: boolean;
  favoriteQuickAmounts: number[];
  setDbReady: (ready: boolean) => void;
  loadSettings: () => Promise<void>;
  setCurrency: (currency: string) => Promise<void>;
  setAppLockEnabled: (enabled: boolean) => Promise<void>;
  setFavoriteQuickAmounts: (amounts: number[]) => Promise<void>;
}

export const useAppStore = create<AppState>((set) => ({
  isDbReady: false,
  currency: 'USD',
  appLockEnabled: false,
  favoriteQuickAmounts: [...DEFAULT_QUICK_AMOUNTS],
  setDbReady: (ready) => set({ isDbReady: ready }),
  loadSettings: async () => {
    const currency = (await getSetting('currency')) ?? 'USD';
    const appLockEnabled = (await getSetting('appLockEnabled')) === 'true';
    const quickRaw = await getSetting(QUICK_AMOUNTS_SETTING_KEY);
    const favoriteQuickAmounts = parseQuickAmountsJson(quickRaw);
    set({ currency, appLockEnabled, favoriteQuickAmounts });
  },
  setCurrency: async (currency) => {
    await setSetting('currency', currency);
    set({ currency });
  },
  setAppLockEnabled: async (enabled) => {
    await setSetting('appLockEnabled', enabled ? 'true' : 'false');
    set({ appLockEnabled: enabled });
  },
  setFavoriteQuickAmounts: async (amounts) => {
    await setSetting(QUICK_AMOUNTS_SETTING_KEY, serializeQuickAmounts(amounts));
    set({ favoriteQuickAmounts: amounts });
  },
}));
