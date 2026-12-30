import { z } from 'zod';
export const demandSchema = z.object({
  title: z.string().trim().min(4).max(100),
  description: z.string().trim().max(1000).default(''),
  category: z.string().trim().min(2).max(40),
  budgetMax: z.number().int().positive().max(10000000),
  quantity: z.number().int().positive().max(10000).default(1),
  country: z.string().trim().length(2).default('IT'),
  urgency: z.enum(['Flexible','Entro 7 giorni','Urgente']).default('Flexible')
});
export type DemandInput = z.infer<typeof demandSchema>;
