import { Router } from "express";
import {
  addCategory,
  editCategory,
  getCategories,
  removeCategory,
} from "../controllers/category.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", getCategories);
router.post("/", requireRole("admin"), addCategory);
router.patch("/:id", requireRole("admin"), editCategory);
router.delete("/:id", requireRole("admin"), removeCategory);

export default router;