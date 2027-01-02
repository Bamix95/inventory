import type { Request } from "express";
import { z } from "zod";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from "../services/product.service.js";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";
import {
  createProductSchema,
  listProductsSchema,
  updateProductSchema,
} from "../validators/product.schema.js";

const isAdmin = (req: Request) => req.user!.role === "admin";

const checkCostAccess = (req: Request) => {
  if (!isAdmin(req) && req.body?.costPrice !== undefined) {
    throw new AppError(403, "Only admins can set cost price");
  }
};

export const getProducts = catchAsync(async (req, res) => {
  res.json(await listProducts(listProductsSchema.parse(req.query), isAdmin(req)));
});

export const getOneProduct = catchAsync(async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  res.json({ product: await getProduct(id, isAdmin(req)) });
});

export const addProduct = catchAsync(async (req, res) => {
  checkCostAccess(req);
  const input = createProductSchema.parse(req.body);
  const product = await createProduct(input, req.user!.id, isAdmin(req));
  res.status(201).json({ product });
});

export const editProduct = catchAsync(async (req, res) => {
  checkCostAccess(req);
  const id = z.uuid().parse(req.params.id);
  const input = updateProductSchema.parse(req.body);
  res.json({ product: await updateProduct(id, input, isAdmin(req)) });
});

export const removeProduct = catchAsync(async (req, res) => {
  await deleteProduct(z.uuid().parse(req.params.id));
  res.status(204).end();
});