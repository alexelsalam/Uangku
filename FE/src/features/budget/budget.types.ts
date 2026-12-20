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

export type WalletType = "Tunai" | "Bank" | "E-wallet" | "Lainnya";

export interface Wallet {
  id: string;
  nama: string;
  jenis: WalletType;
  saldoAwal: number;
  pemasukan: number;
  pengeluaran: number;
  saldo: number;
  archived: boolean;
}

export interface WalletInput {
  nama: string;
  jenis: WalletType;
  saldoAwal: number;
}
