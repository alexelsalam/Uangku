import { create } from "zustand";
import { budgetApi } from "./budget.api";
import { categoryAllocatedTotal } from "./budget.utils";
import type { BudgetCategory, BudgetItemInput } from "./budget.types";

interface BudgetState {
  categories: BudgetCategory[];
  loading: boolean;
  error: string | null;
  fetchCategories: () => Promise<void>;
  addCategory: (nama: string) => Promise<void>;
  updateCategory: (id: string, nama: string) => Promise<void>;
  removeCategory: (id: string) => Promise<void>;
  addItem: (categoryId: string, item: BudgetItemInput) => Promise<void>;
  updateItem: (
    categoryId: string,
    itemId: string,
    item: BudgetItemInput,
  ) => Promise<void>;
  removeItem: (categoryId: string, itemId: string) => Promise<void>;
}

const withRecalculatedWallet = (c: BudgetCategory): BudgetCategory => {
  const allocatedTotal = categoryAllocatedTotal(c);
  return {
    ...c,
    allocatedTotal,
    remaining: allocatedTotal - c.spentTotal,
  };
};

const mapCategory = (
  cats: BudgetCategory[],
  id: string,
  fn: (c: BudgetCategory) => BudgetCategory,
) => cats.map((c) => (c.id === id ? withRecalculatedWallet(fn(c)) : c));

const getErrorMessage = (err: unknown): string =>
  err instanceof Error ? err.message : "Terjadi kesalahan";

export const useBudgetStore = create<BudgetState>((set) => ({
  categories: [],
  loading: false,
  error: null,

  fetchCategories: async () => {
    set({ loading: true, error: null });
    try {
      const categories = await budgetApi.getCategories();
      set({ categories, loading: false });
    } catch (err) {
      set({ error: getErrorMessage(err), loading: false });
    }
  },

  addCategory: async (nama) => {
    const created = await budgetApi.createCategory(nama.trim());
    set((s) => ({ categories: [...s.categories, created] }));
  },

  updateCategory: async (id, nama) => {
    const updated = await budgetApi.updateCategory(id, nama.trim());
    set((s) => ({
      categories: s.categories.map((c) =>
        c.id === id ? { ...c, nama: updated.nama } : c,
      ),
    }));
  },

  removeCategory: async (id) => {
    await budgetApi.deleteCategory(id);
    set((s) => ({ categories: s.categories.filter((c) => c.id !== id) }));
  },

  addItem: async (categoryId, item) => {
    const created = await budgetApi.createItem(categoryId, item);
    set((s) => ({
      categories: mapCategory(s.categories, categoryId, (c) => ({
        ...c,
        items: [...c.items, created],
      })),
    }));
  },

  updateItem: async (categoryId, itemId, item) => {
    const updated = await budgetApi.updateItem(categoryId, itemId, item);
    set((s) => ({
      categories: mapCategory(s.categories, categoryId, (c) => ({
        ...c,
        items: c.items.map((i) => (i.id === itemId ? updated : i)),
      })),
    }));
  },

  removeItem: async (categoryId, itemId) => {
    await budgetApi.deleteItem(categoryId, itemId);
    set((s) => ({
      categories: mapCategory(s.categories, categoryId, (c) => ({
        ...c,
        items: c.items.filter((i) => i.id !== itemId),
      })),
    }));
  },
}));
