import { z } from "zod";

const amount = z.number().int().min(1).max(1_000_000);
const note = z.string().trim().min(3).max(200);

export const adjustStockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("restock"), quantity: amount, note: note.optional() }),
  z.object({ type: z.literal("damage"), quantity: amount, note }),
  z.object({
    type: z.literal("correction"),
    quantity: z.number().int().min(-1_000_000).max(1_000_000).refine((value) => value !== 0),
    note,
  }),
]);

export const listMovementsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type ListMovementsInput = z.infer<typeof listMovementsSchema>;