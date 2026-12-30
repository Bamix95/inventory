import type { Request } from "express";
import { z } from "zod";
import { createSale, getSale, listSales, voidSale } from "../services/sale.service.js";
import { catchAsync } from "../utils/catchAsync.js";
import { createSaleSchema, listSalesSchema } from "../validators/sale.schema.js";

const viewerId = (req: Request) => (req.user!.role === "admin" ? null : req.user!.id);

export const addSale = catchAsync(async (req, res) => {
  const sale = await createSale(req.user!.id, createSaleSchema.parse(req.body));
  res.status(201).json({ sale });
});

export const getSales = catchAsync(async (req, res) => {
  res.json(await listSales(listSalesSchema.parse(req.query), viewerId(req)));
});

export const getOneSale = catchAsync(async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  res.json({ sale: await getSale(id, viewerId(req)) });
});

export const cancelSale = catchAsync(async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  res.json({ sale: await voidSale(id, req.user!.id) });
});