import { z } from 'zod'
import { VISIBILITIES } from '@/aid/api'
import { optionalText, requiredText } from '@/lib/fields'
import { toNumber } from '@/lib/text'

const between = (text: string, min: number, max: number) => {
  const n = toNumber(text)
  return !text || (n >= min && n <= max)
}

/** Same rules as the API (backend-core: distributions/distributions.schemas.ts), with messages. */
export const distributionSchema = z.object({
  name: requiredText(120),
  date: requiredText(10),
  place: optionalText(200),
  categoryId: requiredText(36),
  value: requiredText(20).refine((v) => between(v, 0.01, 9_999_999), 'validation.aidValue'),
  stock: optionalText(20).refine((v) => between(v, 0, 999_999_999), 'validation.number'),
  description: optionalText(300),
  visibility: z.enum(VISIBILITIES),
})
export type DistributionValues = z.infer<typeof distributionSchema>
