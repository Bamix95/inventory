import { Router } from "express";
import { pool } from "../db/db.js";
import { catchAsync } from "../utils/catchAsync.js";

const router = Router();


router.get("/live", (_req, res) => {
  res.json({ message: "API is running" });
});


router.get(
  "/",
  catchAsync(async (_req, res) => {
    await pool.query("SELECT 1");
    res.json({ message: "API and database are working" });
  })
);

export default router;