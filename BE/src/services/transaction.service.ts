import pool from "../lib/db.js";
import type {
  TransactionPayload,
  TransactionFilter,
  DateRange,
  TotalResult,
} from "../types/transaction.types.js";

export class WalletNotFoundError extends Error {
  constructor() {
    super("Dompet kategori tidak ditemukan");
    this.name = "WalletNotFoundError";
  }
}

async function resolveWalletId(
  userId: string,
  tipe: TransactionPayload["tipe"],
  walletId?: string | null,
): Promise<string | null> {
  if (!walletId) return null;
  if (tipe !== "Pengeluaran" && tipe !== "Pemasukan") return null;

  const check = await pool.query(
    `SELECT id FROM wallets WHERE id = $1 AND users_id = $2 AND archived_at IS NULL`,
    [walletId, userId],
  );
  if ((check.rowCount ?? 0) === 0) throw new WalletNotFoundError();
  return walletId;
}

async function resolveLegacyWalletCategoryId(
  userId: string,
  tipe: TransactionPayload["tipe"],
  walletCategoryId?: string | null,
): Promise<string | null> {
  if (tipe !== "Pengeluaran" || !walletCategoryId) return null;
  const check = await pool.query(
    `SELECT id FROM budget_categories WHERE id = $1 AND users_id = $2`,
    [walletCategoryId, userId],
  );
  if ((check.rowCount ?? 0) === 0) throw new WalletNotFoundError();
  return walletCategoryId;
}

export async function findTransactions(
  userId: string,
  filter: TransactionFilter,
  options?: { limit?: number; offset?: number },
) {
  const conditions: string[] = ["t.users_id = $1"];
  const params: unknown[] = [userId];
  let idx = 2;

  const push = (cond: string, ...values: unknown[]) => {
    conditions.push(cond);
    params.push(...values);
    idx += values.length;
  };

  const {
    id,
    tipe,
    kategori,
    min,
    max,
    pembayaran,
    wallet_category_id,
    wallet_id,
    dari,
    sampai,
  } = filter;

  if (id) push(`t.id::text = $${idx}`, id.trim());
  if (tipe) push(`t.tipe = $${idx}`, tipe.trim());
  if (kategori) push(`t.kategori = $${idx}`, kategori.trim());
  if (pembayaran) push(`t.pembayaran = $${idx}`, pembayaran.trim());
  if (wallet_category_id)
    push(`t.wallet_category_id = $${idx}`, wallet_category_id.trim());
  if (wallet_id) push(`t.wallet_id = $${idx}`, wallet_id.trim());

  if (min != null) push(`t.jumlah >= $${idx}`, Number(min));
  if (max != null) push(`t.jumlah <= $${idx}`, Number(max));

  if (dari) push(`t.tanggal >= $${idx}`, dari);
  if (sampai) push(`t.tanggal <= $${idx}`, sampai);

  const limit = options?.limit ?? 50;
  const offset = options?.offset ?? 0;

  const query = `
    SELECT
      t.id,
      t.tipe,
      t.kategori,
      t.jumlah,
      t.pembayaran,
      t.tanggal,
      t.waktu,
      t.catatan,
      COALESCE(t.wallet_id, t.wallet_category_id) AS wallet_id,
      COALESCE(w.nama, bc.nama) AS wallet_name
    FROM transactions t
    LEFT JOIN wallets w ON w.id = t.wallet_id AND w.users_id = t.users_id
    LEFT JOIN budget_categories bc
      ON t.wallet_id IS NULL AND bc.id = t.wallet_category_id AND bc.users_id = t.users_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY t.tanggal DESC, t.waktu DESC
    LIMIT $${idx} OFFSET $${idx + 1}
  `;
  params.push(limit, offset);

  const result = await pool.query(query, params);
  return result.rows;
}

export async function getTotals(userId: string, range: DateRange) {
  const query = `
    SELECT
      COALESCE(SUM(CASE WHEN tipe = 'Pemasukan'   THEN jumlah ELSE 0 END), 0)::integer AS pemasukan,
      COALESCE(SUM(CASE WHEN tipe = 'Pengeluaran' THEN jumlah ELSE 0 END), 0)::integer AS pengeluaran,
      COUNT(*)::integer AS total_transaksi
    FROM transactions
    WHERE users_id = $1
      AND tanggal BETWEEN $2 AND $3
  `;

  const curr = await pool.query(query, [userId, range.dari, range.sampai]);

  const c = curr.rows[0];

  const pemasukan = Number(c.pemasukan);
  const pengeluaran = Number(c.pengeluaran);
  const saldo = pemasukan - pengeluaran;
  const totalTrx = Number(c.total_transaksi);

  return {
    dari: range.dari,
    sampai: range.sampai,
    pemasukan,
    pengeluaran,
    saldo,
    total_transaksi: totalTrx,
  };
}

export async function createTransaction(
  userId: string,
  data: TransactionPayload,
) {
  const walletId = await resolveWalletId(userId, data.tipe, data.wallet_id);
  const walletCategoryId = walletId ? null : await resolveLegacyWalletCategoryId(userId, data.tipe, data.wallet_category_id);

  const query = `
    INSERT INTO transactions
      (users_id, tipe, kategori, jumlah, pembayaran, waktu, tanggal, catatan, wallet_category_id, wallet_id)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id
  `;
  const values = [
    userId,
    data.tipe,
    data.kategori.trim(),
    data.jumlah,
    data.pembayaran.trim(),
    data.waktu,
    data.tanggal,
    data.catatan?.trim() ?? null,
    walletCategoryId,
    walletId,
  ];

  const result = await pool.query(query, values);
  return result.rows[0].id as string;
}

export async function updateTransaction(
  id: string,
  userId: string,
  data: TransactionPayload,
) {
  const walletId = await resolveWalletId(userId, data.tipe, data.wallet_id);
  let walletCategoryId = walletId ? null : await resolveLegacyWalletCategoryId(userId, data.tipe, data.wallet_category_id);
  if (data.tipe === "Pengeluaran" && data.wallet_id && !data.wallet_category_id) {
    const existing = await pool.query<{ wallet_category_id: string | null }>(
      `SELECT wallet_category_id FROM transactions WHERE id = $1 AND users_id = $2`,
      [id, userId],
    );
    walletCategoryId = existing.rows[0]?.wallet_category_id ?? null;
  }

  const query = `
    UPDATE transactions
    SET tipe = $1, kategori = $2, jumlah = $3,
        pembayaran = $4, waktu = $5, tanggal = $6, catatan = $7,
        wallet_category_id = $8, wallet_id = $9
    WHERE id = $10 AND users_id = $11
    RETURNING id
  `;
  const values = [
    data.tipe,
    data.kategori.trim(),
    data.jumlah,
    data.pembayaran.trim(),
    data.waktu,
    data.tanggal,
    data.catatan?.trim() ?? null,
    walletCategoryId,
    walletId,
    id,
    userId,
  ];

  const result = await pool.query(query, values);
  return result.rowCount ?? 0;
}

export async function deleteTransaction(id: string, userId: string) {
  const query = `
    DELETE FROM transactions
    WHERE id = $1 AND users_id = $2
    RETURNING id
  `;
  const result = await pool.query(query, [id, userId]);
  return result.rowCount ?? 0;
}

export async function getBarChartData(userId: string) {
  const query = `
    SELECT
      to_char(tanggal::date, 'YYYY-MM') AS bulan,
      COALESCE(SUM(CASE WHEN tipe = 'Pengeluaran' THEN jumlah ELSE 0 END), 0)::integer AS pengeluaran,
      COALESCE(SUM(CASE WHEN tipe = 'Pemasukan'   THEN jumlah ELSE 0 END), 0)::integer AS pemasukan
    FROM transactions
    WHERE users_id = $1
      AND EXTRACT(YEAR FROM tanggal::date) = EXTRACT(YEAR FROM CURRENT_DATE)
    GROUP BY to_char(tanggal::date, 'YYYY-MM')
    ORDER BY bulan ASC
  `;
  const result = await pool.query(query, [userId]);
  return result.rows;
}

export async function getPieChartData(
  userId: string,
  tipe: string,
  range: DateRange,
) {
  const query = `
    SELECT
      kategori,
      COALESCE(SUM(jumlah), 0)::integer AS jumlah
    FROM transactions
    WHERE users_id = $1
      AND tipe = $2
      AND tanggal BETWEEN $3 AND $4
    GROUP BY kategori
    ORDER BY jumlah DESC
  `;
  const result = await pool.query(query, [
    userId,
    tipe,
    range.dari,
    range.sampai,
  ]);
  return result.rows;
}
export async function getTransactionsForExport(
  userId: string,
  filter: TransactionFilter,
) {
  // reuse findTransactions tapi SELECT kolom spesifik dengan urutan yang rapi untuk CSV
  const conditions: string[] = ["users_id = $1"];
  const params: unknown[] = [userId];
  let idx = 2;

  const { tipe, kategori, dari, sampai } = filter;

  if (tipe) {
    conditions.push(`tipe = $${idx++}`);
    params.push(tipe);
  }
  if (kategori) {
    conditions.push(`kategori = $${idx++}`);
    params.push(kategori.trim());
  }
  if (dari && sampai) {
    conditions.push(`tanggal BETWEEN $${idx} AND $${idx + 1}`);
    params.push(dari, sampai);
  }

  const query = `
    SELECT
      id, tanggal, waktu, tipe, kategori,
      jumlah, pembayaran, catatan
    FROM transactions
    WHERE ${conditions.join(" AND ")}
    ORDER BY tanggal DESC, waktu DESC
  `;

  const result = await pool.query(query, params);
  return result.rows;
}
