export interface BudgetItem {
  id: string;
  nama: string;
  harga: number;
  lama: number; // dalam bulan
  createdAt: string;
}

export interface BudgetCategory {
  id: string;
  nama: string;
  items: BudgetItem[];
  allocatedTotal: number;
  spentTotal: number;
  remaining: number;
}

export type BudgetItemInput = Omit<BudgetItem, "id" | "createdAt">;
