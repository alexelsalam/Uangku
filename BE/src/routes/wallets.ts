import { Router } from "express";
import * as controller from "../controllers/wallet.controller.js";

const router = Router();
router.get("/", controller.list);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.post("/:id/adjust", controller.adjust);
router.delete("/:id", controller.archive);

export default router;
