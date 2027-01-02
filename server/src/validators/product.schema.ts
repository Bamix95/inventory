import { z } from "zod";
import { env } from "../config/env.js";

const count = z.number().int().min(0).max(1_000_000);
const money = z.number().min(0).max(1_000_000_000).multipleOf(0.01);

const fields = z.object({
  name: z.string().trim().min(1).max(150),
  sku: z.string().trim().toUpperCase().min(1).max(40),
  price: money,
  costPrice: money,
  quantity: count,
  lowStockLevel: count,
  categoryId: z.uuid().nullable(),
  imageUrl: z.url().startsWith(`https://res.cloudinary.com/${env.cloudinaryCloudName}/`).nullable(),
});

export const createProductSchema = fields.extend({
  costPrice: money.default(0),
  quantity: count.default(0),
  lowStockLevel: count.default(5),
  categoryId: z.uuid().nullable().default(null),
  imageUrl: fields.shape.imageUrl.default(null),
});

export const updateProductSchema = fields
  .omit({ quantity: true })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });

export const listProductsSchema = z.object({
  search: z.string().trim().max(100).optional(),
  categoryId: z.uuid().optional(),
  lowStock: z.enum(["true", "false"]).default("false"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsInput = z.infer<typeof listProductsSchema>;