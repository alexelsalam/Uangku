import pool from "../lib/db.js";
import type { WalletDTO, WalletPayload } from "../types/wallet.types.js";

interface WalletRow {
  id: string;
  nama: string;
  jenis: WalletDTO["jenis"];
  saldo_awal: string | number;
  pemasukan: string | number;
  pengeluaran: string | number;
  archived: boolean;
  adjustment?: string | number;
}

const WALLET_SELECT = `
  SELECT w.id, w.nama, w.jenis, w.saldo_awal,
    COALESCE(SUM(t.jumlah) FILTER (WHERE t.tipe = 'Pemasukan'), 0)::bigint AS pemasukan,
    COALESCE(SUM(t.jumlah) FILTER (WHERE t.tipe = 'Pengeluaran'), 0)::bigint AS pengeluaran,
    COALESCE((SELECT SUM(a.selisih) FROM wallet_adjustments a WHERE a.wallet_id = w.id AND a.users_id = w.users_id), 0)::bigint AS adjustment,
    (w.archived_at IS NOT NULL) AS archived
  FROM wallets w
  LEFT JOIN transactions t ON t.wallet_id = w.id AND t.users_id = w.users_id
`;

function mapWallet(row: WalletRow): WalletDTO {
  const saldoAwal = Number(row.saldo_awal);
  const pemasukan = Number(row.pemasukan);
  const pengeluaran = Number(row.pengeluaran);
  return {
    id: row.id,
    nama: row.nama,
    jenis: row.jenis,
    saldoAwal,
    pemasukan,
    pengeluaran,
    saldo: saldoAwal + pemasukan - pengeluaran + Number(row.adjustment ?? 0),
    archived: row.archived,
  };
}

export async function listWallets(userId: string): Promise<WalletDTO[]> {
  const result = await pool.query<WalletRow>(
    `${WALLET_SELECT}
     WHERE w.users_id = $1
     GROUP BY w.id
     ORDER BY w.archived_at NULLS FIRST, w.created_at, w.id`,
    [userId],
  );
  return result.rows.map(mapWallet);
}

export async function createWallet(userId: string, payload: WalletPayload) {
  const result = await pool.query<{ id: string }>(
    `INSERT INTO wallets (users_id, nama, jenis, saldo_awal)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [userId, payload.nama.trim(), payload.jenis, payload.saldoAwal],
  );
  const wallets = await listWallets(userId);
  return wallets.find((wallet) => wallet.id === result.rows[0].id)!;
}

export async function updateWallet(userId: string, id: string, payload: WalletPayload) {
  const result = await pool.query(
    `UPDATE wallets SET nama = $1, jenis = $2, saldo_awal = $3
     WHERE id = $4 AND users_id = $5 AND archived_at IS NULL RETURNING id`,
    [payload.nama.trim(), payload.jenis, payload.saldoAwal, id, userId],
  );
  if (!result.rowCount) return null;
  const wallets = await listWallets(userId);
  return wallets.find((wallet) => wallet.id === id) ?? null;
}

export async function archiveWallet(userId: string, id: string) {
  const result = await pool.query(
    `UPDATE wallets SET archived_at = now()
     WHERE id = $1 AND users_id = $2 AND archived_at IS NULL RETURNING id`,
    [id, userId],
  );
  return result.rowCount ?? 0;
}

export async function adjustBalance(userId: string, id: string, saldoAktual: number) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query<{ saldo: string | number }>(
      `SELECT w.saldo_awal
         + COALESCE(SUM(t.jumlah) FILTER (WHERE t.tipe = 'Pemasukan'), 0)
         - COALESCE(SUM(t.jumlah) FILTER (WHERE t.tipe = 'Pengeluaran'), 0)
         + COALESCE((SELECT SUM(selisih) FROM wallet_adjustments WHERE wallet_id = w.id AND users_id = w.users_id), 0) AS saldo
       FROM wallets w
       LEFT JOIN transactions t ON t.wallet_id = w.id AND t.users_id = w.users_id
       WHERE w.id = $1 AND w.users_id = $2 AND w.archived_at IS NULL
       GROUP BY w.id FOR UPDATE`,
      [id, userId],
    );
    if (!current.rowCount) {
      await client.query("ROLLBACK");
      return null;
    }
    const selisih = saldoAktual - Number(current.rows[0].saldo);
    if (selisih !== 0) {
      await client.query(
        `INSERT INTO wallet_adjustments (wallet_id, users_id, selisih) VALUES ($1, $2, $3)`,
        [id, userId, selisih],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  const wallets = await listWallets(userId);
  return wallets.find((wallet) => wallet.id === id) ?? null;
}
