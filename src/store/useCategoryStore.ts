import { create } from 'zustand';

import {
  addCategory,
  deleteCategory,
  getAllCategories,
  getCategoriesByType,
  updateCategory,
} from '@/database/categoryService';
import type { Category, TransactionType } from '@/types';

interface CategoryState {
  categories: Category[];
  loading: boolean;
  loadCategories: () => Promise<void>;
  loadByType: (type: TransactionType) => Promise<Category[]>;
  add: (name: string, type: TransactionType, icon: string | null, color: string | null) => Promise<void>;
  update: (id: number, name: string, icon: string | null, color: string | null) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

export const useCategoryStore = create<CategoryState>((set) => ({
  categories: [],
  loading: false,
  loadCategories: async () => {
    set({ loading: true });
    try {
      const categories = await getAllCategories();
      set({ categories });
    } finally {
      set({ loading: false });
    }
  },
  loadByType: async (type) => getCategoriesByType(type),
  add: async (name, type, icon, color) => {
    await addCategory(name, type, icon, color);
    const categories = await getAllCategories();
    set({ categories });
  },
  update: async (id, name, icon, color) => {
    await updateCategory(id, name, icon, color);
    const categories = await getAllCategories();
    set({ categories });
  },
  remove: async (id) => {
    await deleteCategory(id);
    const categories = await getAllCategories();
    set({ categories });
  },
}));
