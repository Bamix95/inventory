import { Router } from "express";
import {
  addProduct,
  editProduct,
  getOneProduct,
  getProducts,
  removeProduct,
} from "../controllers/product.controller.js";
import { changeStock, getMovements } from "../controllers/stock.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", getProducts);
router.get("/:id", getOneProduct);
router.post("/", addProduct);
router.patch("/:id", editProduct);
router.delete("/:id", requireRole("admin"), removeProduct);
router.post("/:id/stock", changeStock);
router.get("/:id/movements", getMovements);

export default router;