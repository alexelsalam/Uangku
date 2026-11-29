import { Router } from "express";
import * as controller from "../controllers/budget.controller.js";

const router = Router();

router.get("/", controller.getCategories);
router.post("/categories", controller.createCategory);
router.put("/categories/:categoryId", controller.updateCategory);
router.delete("/categories/:categoryId", controller.deleteCategory);
router.post("/categories/:categoryId/items", controller.createItem);
router.put("/categories/:categoryId/items/:itemId", controller.updateItem);
router.delete("/categories/:categoryId/items/:itemId", controller.deleteItem);

export default router;
