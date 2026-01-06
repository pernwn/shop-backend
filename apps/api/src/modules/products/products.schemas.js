import { z } from "zod";

export const createProductSchema = z.object({
    sku: z.string().min(3),
    title: z.string().min(2),
    description: z.string().optional(),
    price_cents: z.number().int().min(0),
    currency: z.string().min(3).default("DKK"),
    category: z.string().min(3),
    active: z.boolean().optional()
})