import { Router } from "express";
import { addUser, editUser, getUsers } from "../controllers/user.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", getUsers);
router.post("/", addUser);
router.patch("/:id", editUser);

export default router;