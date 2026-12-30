import { z } from "zod";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from "../services/product.service.js";
import { catchAsync } from "../utils/catchAsync.js";
import {
  createProductSchema,
  listProductsSchema,
  updateProductSchema,
} from "../validators/product.schema.js";

export const getProducts = catchAsync(async (req, res) => {
  res.json(await listProducts(listProductsSchema.parse(req.query)));
});

export const getOneProduct = catchAsync(async (req, res) => {
  res.json({ product: await getProduct(z.uuid().parse(req.params.id)) });
});

export const addProduct = catchAsync(async (req, res) => {
  const product = await createProduct(createProductSchema.parse(req.body), req.user!.id);
  res.status(201).json({ product });
});

export const editProduct = catchAsync(async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  res.json({ product: await updateProduct(id, updateProductSchema.parse(req.body)) });
});

export const removeProduct = catchAsync(async (req, res) => {
  await deleteProduct(z.uuid().parse(req.params.id));
  res.status(204).end();
});