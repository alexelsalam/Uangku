import pool from "../lib/db.js";
import type {
  BudgetCategoryDTO,
  BudgetItemDTO,
  ItemPayload,
} from "../types/budget.types.js";

function getJakartaYearMonth(date: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value ?? 0);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 1);
  return { year, month };
}

function monthsElapsed(createdAt: Date, now: { year: number; month: number }): number {
  const created = getJakartaYearMonth(createdAt);
  return Math.max(1, (now.year - created.year) * 12 + (now.month - created.month) + 1);
}

function monthlyCost(harga: number, lama: number): number {
  return lama > 0 ? Math.round(harga / lama) : 0;
}

export async function getBudgetCategories(
  userId: string,
): Promise<BudgetCategoryDTO[]> {
  const [catResult, itemResult, spentResult] = await Promise.all([
    pool.query<{ id: string; nama: string }>(
      `SELECT id, nama
       FROM budget_categories
       WHERE users_id = $1
       ORDER BY created_at ASC, id ASC`,
      [userId],
    ),
    pool.query<{
      id: string;
      category_id: string;
      nama: string;
      harga: string | number;
      lama: string | number;
      created_at: Date | string;
    }>(
      `SELECT id, category_id, nama, harga, lama, created_at
       FROM budget_items
       WHERE users_id = $1
       ORDER BY created_at ASC, id ASC`,
      [userId],
    ),
    pool.query<{ wallet_category_id: string; spent: string | number }>(
      `SELECT wallet_category_id, COALESCE(SUM(jumlah), 0)::bigint AS spent
       FROM transactions
       WHERE users_id = $1
         AND tipe = 'Pengeluaran'
         AND wallet_category_id IS NOT NULL
       GROUP BY wallet_category_id`,
      [userId],
    ),
  ]);

  const nowYM = getJakartaYearMonth(new Date());
  const itemsByCategory = new Map<string, BudgetItemDTO[]>();
  const allocatedByCategory = new Map<string, number>();

  for (const row of itemResult.rows) {
    const harga = Number(row.harga);
    const lama = Number(row.lama);
    const createdDate = new Date(row.created_at);
    const list = itemsByCategory.get(row.category_id) ?? [];
    list.push({
      id: row.id,
      nama: row.nama,
      harga,
      lama,
      createdAt: createdDate.toISOString(),
    });
    itemsByCategory.set(row.category_id, list);

    const itemAllocated =
      monthlyCost(harga, lama) * monthsElapsed(createdDate, nowYM);
    allocatedByCategory.set(
      row.category_id,
      (allocatedByCategory.get(row.category_id) ?? 0) + itemAllocated,
    );
  }

  const spentByCategory = new Map<string, number>();
  for (const row of spentResult.rows) {
    spentByCategory.set(row.wallet_category_id, Number(row.spent));
  }

  return catResult.rows.map((cat) => {
    const allocatedTotal = allocatedByCategory.get(cat.id) ?? 0;
    const spentTotal = spentByCategory.get(cat.id) ?? 0;
    return {
      id: cat.id,
      nama: cat.nama,
      items: itemsByCategory.get(cat.id) ?? [],
      allocatedTotal,
      spentTotal,
      remaining: allocatedTotal - spentTotal,
    };
  });
}

export async function createCategory(
  userId: string,
  nama: string,
): Promise<BudgetCategoryDTO> {
  const result = await pool.query<{ id: string; nama: string }>(
    `INSERT INTO budget_categories (users_id, nama)
     VALUES ($1, $2)
     RETURNING id, nama`,
    [userId, nama.trim()],
  );
  return {
    id: result.rows[0].id,
    nama: result.rows[0].nama,
    items: [],
    allocatedTotal: 0,
    spentTotal: 0,
    remaining: 0,
  };
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  nama: string,
): Promise<{ id: string; nama: string } | null> {
  const result = await pool.query<{ id: string; nama: string }>(
    `UPDATE budget_categories
     SET nama = $1
     WHERE id = $2 AND users_id = $3
     RETURNING id, nama`,
    [nama.trim(), categoryId, userId],
  );
  return result.rows[0] ?? null;
}

export async function deleteCategory(
  userId: string,
  categoryId: string,
): Promise<number> {
  const result = await pool.query(
    `DELETE FROM budget_categories
     WHERE id = $1 AND users_id = $2
     RETURNING id`,
    [categoryId, userId],
  );
  return result.rowCount ?? 0;
}

export async function createItem(
  userId: string,
  categoryId: string,
  item: ItemPayload,
): Promise<BudgetItemDTO | null> {
  const catCheck = await pool.query(
    `SELECT id FROM budget_categories WHERE id = $1 AND users_id = $2`,
    [categoryId, userId],
  );
  if ((catCheck.rowCount ?? 0) === 0) return null;

  const result = await pool.query<{
    id: string;
    nama: string;
    harga: string | number;
    lama: string | number;
    created_at: Date | string;
  }>(
    `INSERT INTO budget_items (category_id, users_id, nama, harga, lama)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, nama, harga, lama, created_at`,
    [categoryId, userId, item.nama.trim(), Math.round(item.harga), item.lama],
  );

  const row = result.rows[0];
  return {
    id: row.id,
    nama: row.nama,
    harga: Number(row.harga),
    lama: Number(row.lama),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function updateItem(
  userId: string,
  categoryId: string,
  itemId: string,
  item: ItemPayload,
): Promise<BudgetItemDTO | null> {
  const result = await pool.query<{
    id: string;
    nama: string;
    harga: string | number;
    lama: string | number;
    created_at: Date | string;
  }>(
    `UPDATE budget_items
     SET nama = $1, harga = $2, lama = $3
     WHERE id = $4 AND category_id = $5 AND users_id = $6
     RETURNING id, nama, harga, lama, created_at`,
    [
      item.nama.trim(),
      Math.round(item.harga),
      item.lama,
      itemId,
      categoryId,
      userId,
    ],
  );
  if ((result.rowCount ?? 0) === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id,
    nama: row.nama,
    harga: Number(row.harga),
    lama: Number(row.lama),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function deleteItem(
  userId: string,
  categoryId: string,
  itemId: string,
): Promise<number> {
  const result = await pool.query(
    `DELETE FROM budget_items
     WHERE id = $1 AND category_id = $2 AND users_id = $3
     RETURNING id`,
    [itemId, categoryId, userId],
  );
  return result.rowCount ?? 0;
}
