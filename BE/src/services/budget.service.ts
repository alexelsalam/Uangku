import pool from "../lib/db.js";
import type {
  BudgetCategoryDTO,
  BudgetItemDTO,
  ItemPayload,
} from "../types/budget.types.js";

export async function getBudgetCategories(
  userId: string,
): Promise<BudgetCategoryDTO[]> {
  const [catResult, itemResult] = await Promise.all([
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
    }>(
      `SELECT id, category_id, nama, harga, lama
       FROM budget_items
       WHERE users_id = $1
       ORDER BY created_at ASC, id ASC`,
      [userId],
    ),
  ]);

  const itemsByCategory = new Map<string, BudgetItemDTO[]>();
  for (const row of itemResult.rows) {
    const list = itemsByCategory.get(row.category_id) ?? [];
    list.push({
      id: row.id,
      nama: row.nama,
      harga: Number(row.harga),
      lama: Number(row.lama),
    });
    itemsByCategory.set(row.category_id, list);
  }

  return catResult.rows.map((cat) => ({
    id: cat.id,
    nama: cat.nama,
    items: itemsByCategory.get(cat.id) ?? [],
  }));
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
  };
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
  }>(
    `INSERT INTO budget_items (category_id, users_id, nama, harga, lama)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, nama, harga, lama`,
    [categoryId, userId, item.nama.trim(), Math.round(item.harga), item.lama],
  );

  const row = result.rows[0];
  return {
    id: row.id,
    nama: row.nama,
    harga: Number(row.harga),
    lama: Number(row.lama),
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
  }>(
    `UPDATE budget_items
     SET nama = $1, harga = $2, lama = $3
     WHERE id = $4 AND category_id = $5 AND users_id = $6
     RETURNING id, nama, harga, lama`,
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
