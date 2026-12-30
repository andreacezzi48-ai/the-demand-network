import { z } from 'zod';

export const demandCategories = [
  'Tecnologia',
  'Casa',
  'Moda',
  'Sport',
  'Gaming',
  'Beauty',
  'Lifestyle',
  'Altro'
] as const;

export const MAX_BUDGET_CENTS = 10_000_000;
export const MAX_QUANTITY = 10_000;

export const demandSchema = z.object({
  title: z.string().trim().min(4, 'Inserisci almeno 4 caratteri.').max(100, 'Massimo 100 caratteri.'),
  description: z.string().trim().max(1000, 'Massimo 1000 caratteri.').default(''),
  category: z.enum(demandCategories, { error: 'Seleziona una categoria valida.' }),
  budgetMax: z.number().int().positive('Il budget deve essere maggiore di zero.').max(MAX_BUDGET_CENTS, 'Il budget massimo è 100.000 €.'),
  quantity: z.number().int().positive('La quantità deve essere almeno 1.').max(MAX_QUANTITY, 'La quantità massima è 10.000.').default(1),
  country: z.string().trim().regex(/^[a-zA-Z]{2}$/, 'Inserisci un codice paese di 2 lettere.').default('IT'),
  urgency: z.enum(['Flexible', 'Entro 7 giorni', 'Urgente']).default('Flexible')
});

export type DemandInput = z.infer<typeof demandSchema>;
