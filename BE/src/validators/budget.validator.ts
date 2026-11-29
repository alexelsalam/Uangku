import type { CategoryPayload, ItemPayload } from "../types/budget.types.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateUuid(id: string | undefined, label = "ID"): string | null {
  if (!id || !UUID_REGEX.test(id)) return `${label} tidak valid`;
  return null;
}

export function validateCategoryPayload(
  body: Partial<CategoryPayload> | undefined,
): string | null {
  if (!body || typeof body.nama !== "string" || !body.nama.trim()) {
    return "Nama kategori wajib diisi";
  }
  return null;
}

export function validateItemPayload(
  body: Partial<ItemPayload> | undefined,
): string | null {
  if (!body || typeof body.nama !== "string" || !body.nama.trim()) {
    return "Nama sub item wajib diisi";
  }
  if (
    typeof body.harga !== "number" ||
    !Number.isFinite(body.harga) ||
    body.harga <= 0
  ) {
    return "Harga harus lebih dari 0";
  }
  if (
    typeof body.lama !== "number" ||
    !Number.isInteger(body.lama) ||
    body.lama < 1
  ) {
    return "Lama pemakaian minimal 1 bulan";
  }
  return null;
}
