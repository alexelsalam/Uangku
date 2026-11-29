import type { Request, Response } from "express";
import * as service from "../services/budget.service.js";
import * as validator from "../validators/budget.validator.js";
import type { CategoryPayload, ItemPayload } from "../types/budget.types.js";

const SERVER_ERROR = "Terjadi kesalahan server";

export async function getCategories(req: Request, res: Response) {
  try {
    const categories = await service.getBudgetCategories(req.user as string);
    return res.json(categories);
  } catch (error) {
    console.error("getCategories:", error);
    return res.status(500).json({ error: SERVER_ERROR });
  }
}

export async function createCategory(req: Request, res: Response) {
  try {
    const err = validator.validateCategoryPayload(
      req.body as Partial<CategoryPayload>,
    );
    if (err) return res.status(400).json({ error: err });

    const created = await service.createCategory(
      req.user as string,
      (req.body as CategoryPayload).nama,
    );
    return res.status(201).json(created);
  } catch (error) {
    console.error("createCategory:", error);
    return res.status(500).json({ error: SERVER_ERROR });
  }
}

export async function updateCategory(req: Request, res: Response) {
  try {
    const categoryId = req.params.categoryId as string;
    const idErr = validator.validateUuid(categoryId, "ID kategori");
    if (idErr) return res.status(400).json({ error: idErr });

    const err = validator.validateCategoryPayload(
      req.body as Partial<CategoryPayload>,
    );
    if (err) return res.status(400).json({ error: err });

    const updated = await service.updateCategory(
      req.user as string,
      categoryId,
      (req.body as CategoryPayload).nama,
    );
    if (!updated) {
      return res
        .status(404)
        .json({ error: "Kategori tidak ditemukan atau bukan milik kamu" });
    }
    return res.json(updated);
  } catch (error) {
    console.error("updateCategory:", error);
    return res.status(500).json({ error: SERVER_ERROR });
  }
}

export async function deleteCategory(req: Request, res: Response) {
  try {
    const categoryId = req.params.categoryId as string;
    const idErr = validator.validateUuid(categoryId, "ID kategori");
    if (idErr) return res.status(400).json({ error: idErr });

    const affected = await service.deleteCategory(
      req.user as string,
      categoryId,
    );
    if (affected === 0) {
      return res
        .status(404)
        .json({ error: "Kategori tidak ditemukan atau bukan milik kamu" });
    }
    return res.json({ message: "Kategori berhasil dihapus" });
  } catch (error) {
    console.error("deleteCategory:", error);
    return res.status(500).json({ error: SERVER_ERROR });
  }
}

export async function createItem(req: Request, res: Response) {
  try {
    const categoryId = req.params.categoryId as string;
    const idErr = validator.validateUuid(categoryId, "ID kategori");
    if (idErr) return res.status(400).json({ error: idErr });

    const err = validator.validateItemPayload(req.body as Partial<ItemPayload>);
    if (err) return res.status(400).json({ error: err });

    const created = await service.createItem(
      req.user as string,
      categoryId,
      req.body as ItemPayload,
    );
    if (!created) {
      return res
        .status(404)
        .json({ error: "Kategori tidak ditemukan atau bukan milik kamu" });
    }
    return res.status(201).json(created);
  } catch (error) {
    console.error("createItem:", error);
    return res.status(500).json({ error: SERVER_ERROR });
  }
}

export async function updateItem(req: Request, res: Response) {
  try {
    const categoryId = req.params.categoryId as string;
    const itemId = req.params.itemId as string;
    const catErr = validator.validateUuid(categoryId, "ID kategori");
    if (catErr) return res.status(400).json({ error: catErr });
    const itemErr = validator.validateUuid(itemId, "ID sub item");
    if (itemErr) return res.status(400).json({ error: itemErr });

    const err = validator.validateItemPayload(req.body as Partial<ItemPayload>);
    if (err) return res.status(400).json({ error: err });

    const updated = await service.updateItem(
      req.user as string,
      categoryId,
      itemId,
      req.body as ItemPayload,
    );
    if (!updated) {
      return res
        .status(404)
        .json({ error: "Sub item tidak ditemukan atau bukan milik kamu" });
    }
    return res.json(updated);
  } catch (error) {
    console.error("updateItem:", error);
    return res.status(500).json({ error: SERVER_ERROR });
  }
}

export async function deleteItem(req: Request, res: Response) {
  try {
    const categoryId = req.params.categoryId as string;
    const itemId = req.params.itemId as string;
    const catErr = validator.validateUuid(categoryId, "ID kategori");
    if (catErr) return res.status(400).json({ error: catErr });
    const itemErr = validator.validateUuid(itemId, "ID sub item");
    if (itemErr) return res.status(400).json({ error: itemErr });

    const affected = await service.deleteItem(
      req.user as string,
      categoryId,
      itemId,
    );
    if (affected === 0) {
      return res
        .status(404)
        .json({ error: "Sub item tidak ditemukan atau bukan milik kamu" });
    }
    return res.json({ message: "Sub item berhasil dihapus" });
  } catch (error) {
    console.error("deleteItem:", error);
    return res.status(500).json({ error: SERVER_ERROR });
  }
}
