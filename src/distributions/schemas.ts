import { z } from 'zod'
import { VISIBILITIES } from '@/aid/api'
import { amount, optionalText, requiredText } from '@/lib/fields'

/** Same rules as the API (backend-core: distributions/distributions.schemas.ts), with messages. */
export const distributionSchema = z.object({
  name: requiredText(120),
  // The bounds catch mistyped years
  date: requiredText(12).refine(
    (day) => !day || (day >= '2000-01-01' && day <= '2099-12-31' && day.length === 10),
    'validation.year',
  ),
  place: optionalText(200),
  categoryId: requiredText(36),
  value: amount(0.01, 9_999_999).min(1, 'validation.required'),
  stock: amount(0, 999_999_999),
  description: optionalText(300),
  visibility: z.enum(VISIBILITIES),
})
export type DistributionValues = z.infer<typeof distributionSchema>
