import { z } from "zod";

export const analyticsSchema = z.object({
  days: z.enum(["7", "30", "90"]).default("7").transform(Number),
});