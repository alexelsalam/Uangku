export type TipeTransaksi = "Pemasukan" | "Pengeluaran";

export interface TransactionPayload {
  tipe: TipeTransaksi;
  kategori: string;
  jumlah: number;
  pembayaran: string;
  waktu: string;
  tanggal: string;
  catatan?: string;
  wallet_id?: string | null;
  wallet_category_id?: string | null;
}

export interface TransactionFilter {
  id?: string;
  tipe?: string;
  kategori?: string;
  min?: string;
  max?: string;
  pembayaran?: string;
  wallet_category_id?: string;
  wallet_id?: string;
  dari?: string;
  sampai?: string;
}

export interface DateRange {
  dari: string;
  sampai: string;
}

export interface TotalResult {
  dari: string;
  sampai: string;
  pemasukan: number;
  pengeluaran: number;
  saldo: number;
  total_transaksi: number;
}
