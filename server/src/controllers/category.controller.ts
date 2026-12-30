import { z } from "zod";
import {
  createCategory,
  deleteCategory,
  listCategories,
  renameCategory,
} from "../services/category.service.js";
import { catchAsync } from "../utils/catchAsync.js";
import { categorySchema } from "../validators/category.schema.js";

export const getCategories = catchAsync(async (_req, res) => {
  res.json({ categories: await listCategories() });
});

export const addCategory = catchAsync(async (req, res) => {
  const { name } = categorySchema.parse(req.body);
  res.status(201).json({ category: await createCategory(name) });
});

export const editCategory = catchAsync(async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  const { name } = categorySchema.parse(req.body);
  res.json({ category: await renameCategory(id, name) });
});

export const removeCategory = catchAsync(async (req, res) => {
  await deleteCategory(z.uuid().parse(req.params.id));
  res.status(204).end();
});