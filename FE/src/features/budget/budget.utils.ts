import type { BudgetCategory, BudgetItem } from "./budget.types";

function getJakartaYearMonth(date: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === "year")?.value ?? 0);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 0);
  return { year, month };
}

/** Biaya per bulan = harga ÷ lama pemakaian, dibulatkan agar total = angka yang tampil */
export const monthlyCost = (item: Pick<BudgetItem, "harga" | "lama">): number =>
  item.lama > 0 ? Math.round(item.harga / item.lama) : 0;

/** Jumlah bulan kalender berjalan sejak item dibuat (zona waktu Asia/Jakarta, minimal 1) */
export const monthsElapsed = (createdAt?: string): number => {
  if (!createdAt) return 1;
  const createdDate = new Date(createdAt);
  if (Number.isNaN(createdDate.getTime())) return 1;

  const nowYm = getJakartaYearMonth(new Date());
  const createdYm = getJakartaYearMonth(createdDate);
  const diff =
    (nowYm.year - createdYm.year) * 12 + (nowYm.month - createdYm.month) + 1;
  return Math.max(1, diff);
};

export const itemAccumulatedTotal = (
  item: Pick<BudgetItem, "harga" | "lama" | "createdAt">,
): number => monthlyCost(item) * monthsElapsed(item.createdAt);

export const categoryTotal = (cat: BudgetCategory): number =>
  cat.items.reduce((sum, item) => sum + monthlyCost(item), 0);

export const categoryAllocatedTotal = (cat: BudgetCategory): number =>
  cat.items.reduce((sum, item) => sum + itemAccumulatedTotal(item), 0);

export const grandTotal = (cats: BudgetCategory[]): number =>
  cats.reduce((sum, cat) => sum + categoryTotal(cat), 0);

export const grandWalletAllocated = (cats: BudgetCategory[]): number =>
  cats.reduce((sum, cat) => sum + cat.allocatedTotal, 0);

export const grandWalletSpent = (cats: BudgetCategory[]): number =>
  cats.reduce((sum, cat) => sum + cat.spentTotal, 0);

export const grandWalletRemaining = (cats: BudgetCategory[]): number =>
  cats.reduce((sum, cat) => sum + cat.remaining, 0);

export const parseNumber = (value: string): number =>
  parseInt(value.replace(/\D/g, ""), 10) || 0;
