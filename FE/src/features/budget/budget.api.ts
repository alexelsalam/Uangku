/// <reference types="vite/client" />
import type {
  BudgetCategory,
  BudgetItem,
  BudgetItemInput,
  Wallet,
  WalletInput,
} from "./budget.types";

const API_BASE = import.meta.env.VITE_API_URL || "";

async function walletRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/wallets${path}`, {
    ...options,
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || res.statusText || "Gagal menghubungi server");
  return data as T;
}

export const walletApi = {
  list: () => walletRequest<Wallet[]>(""),
  create: (input: WalletInput) => walletRequest<Wallet>("", { method: "POST", body: JSON.stringify(input) }),
  update: (id: string, input: WalletInput) => walletRequest<Wallet>(`/${id}`, { method: "PUT", body: JSON.stringify(input) }),
  archive: (id: string) => walletRequest<{ message: string }>(`/${id}`, { method: "DELETE" }),
  adjust: (id: string, saldoAktual: number) => walletRequest<Wallet>(`/${id}/adjust`, { method: "POST", body: JSON.stringify({ saldoAktual }) }),
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/budgets${path}`, {
    ...options,
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (data && (data.error || data.message)) ||
      res.statusText ||
      "Gagal menghubungi server";
    throw new Error(msg);
  }
  return data as T;
}

export const budgetApi = {
  getCategories: () => request<BudgetCategory[]>(""),

  createCategory: (nama: string) =>
    request<BudgetCategory>("/categories", {
      method: "POST",
      body: JSON.stringify({ nama }),
    }),

  updateCategory: (categoryId: string, nama: string) =>
    request<{ id: string; nama: string }>(`/categories/${categoryId}`, {
      method: "PUT",
      body: JSON.stringify({ nama }),
    }),

  deleteCategory: (categoryId: string) =>
    request<{ message: string }>(`/categories/${categoryId}`, {
      method: "DELETE",
    }),

  createItem: (categoryId: string, item: BudgetItemInput) =>
    request<BudgetItem>(`/categories/${categoryId}/items`, {
      method: "POST",
      body: JSON.stringify(item),
    }),

  updateItem: (categoryId: string, itemId: string, item: BudgetItemInput) =>
    request<BudgetItem>(`/categories/${categoryId}/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify(item),
    }),

  deleteItem: (categoryId: string, itemId: string) =>
    request<{ message: string }>(`/categories/${categoryId}/items/${itemId}`, {
      method: "DELETE",
    }),
};
