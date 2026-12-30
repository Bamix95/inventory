import { z } from "zod";
import { adjustStock, listMovements } from "../services/stock.service.js";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";
import { adjustStockSchema, listMovementsSchema } from "../validators/stock.schema.js";

export const changeStock = catchAsync(async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  const input = adjustStockSchema.parse(req.body);

  if (input.type === "correction" && req.user!.role !== "admin") {
    throw new AppError(403, "Only admins can make corrections");
  }

  res.json({ quantity: await adjustStock(id, req.user!.id, input) });
});

export const getMovements = catchAsync(async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  res.json(await listMovements(id, listMovementsSchema.parse(req.query)));
});