import { Router } from "express";
import { addSale, cancelSale, getOneSale, getSales } from "../controllers/sale.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", getSales);
router.get("/:id", getOneSale);
router.post("/", addSale);
router.post("/:id/void", requireRole("admin"), cancelSale);

export default router;