export type Tipe = "Pemasukan" | "Pengeluaran";
export type Period = "Bulanan" | "Mingguan" | "3 Bulan" | "Tahunan";
export interface Transactions {
  id: string | number;
  kategori: string;
  catatan: string;
  jumlah: number;
  pembayaran: string;
  tipe: Tipe;
  admin: string;
  waktu: string;
  tanggal: string;
  wallet_category_id?: string | null;
  wallet_id?: string | null;
  wallet_name?: string | null;
}
export interface Payload {
  users_id: string;
  tipe: Tipe;
  kategori: string;
  jumlah: number;
  admin: string;
  pembayaran: string;
  waktu: string;
  tanggal: string;
  catatan?: string;
  wallet_category_id?: string | null;
  wallet_id?: string | null;
}
