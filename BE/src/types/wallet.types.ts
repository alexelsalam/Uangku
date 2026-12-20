export type WalletType = "Tunai" | "Bank" | "E-wallet" | "Lainnya";

export interface WalletDTO {
  id: string;
  nama: string;
  jenis: WalletType;
  saldoAwal: number;
  pemasukan: number;
  pengeluaran: number;
  saldo: number;
  archived: boolean;
}

export interface WalletPayload {
  nama: string;
  jenis: WalletType;
  saldoAwal: number;
}
