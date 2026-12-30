import { Router } from "express";
import {
  changePassword,
  login,
  logout,
  logoutAll,
  me,
  refresh,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";

const router = Router();

router.post("/login", authLimiter, login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/logout-all", requireAuth, logoutAll);
router.patch("/password", requireAuth, authLimiter, changePassword);
router.get("/me", requireAuth, me);

export default router;