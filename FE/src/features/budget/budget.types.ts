export interface BudgetItem {
  id: string;
  nama: string;
  harga: number;
  lama: number; // dalam bulan
}

export interface BudgetCategory {
  id: string;
  nama: string;
  items: BudgetItem[];
}

export type BudgetItemInput = Omit<BudgetItem, "id">;
