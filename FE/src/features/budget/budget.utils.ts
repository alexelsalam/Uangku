import type { BudgetCategory, BudgetItem } from "./budget.types";

/** Biaya per bulan = harga ÷ lama pemakaian, dibulatkan agar total = angka yang tampil */
export const monthlyCost = (item: Pick<BudgetItem, "harga" | "lama">): number =>
  item.lama > 0 ? Math.round(item.harga / item.lama) : 0;

export const categoryTotal = (cat: BudgetCategory): number =>
  cat.items.reduce((sum, item) => sum + monthlyCost(item), 0);

export const grandTotal = (cats: BudgetCategory[]): number =>
  cats.reduce((sum, cat) => sum + categoryTotal(cat), 0);

export const parseNumber = (value: string): number =>
  parseInt(value.replace(/\D/g, ""), 10) || 0;
