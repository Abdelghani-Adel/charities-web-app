import { z } from 'zod'
import { optionalText, requiredText } from '@/lib/fields'
import { toNumber } from '@/lib/text'
import { VISIBILITIES } from './api'

/** Today in Egypt as YYYY-MM-DD, the latest day the API takes. */
export const today = (at = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(at)

/** Same rules as the API (backend-core: aid/aid.schemas.ts), with messages. */
export const aidSchema = z.object({
  categoryId: requiredText(36),
  value: requiredText(20).refine((v) => {
    const n = toNumber(v)
    return !v || (n >= 0.01 && n <= 9_999_999)
  }, 'validation.aidValue'),
  aidDate: requiredText(10).refine(
    (v) => !v || (v >= '2000-01-01' && v <= today()),
    'validation.pastDate',
  ),
  visibility: z.enum(VISIBILITIES),
  description: optionalText(300),
  notes: optionalText(1000),
})
export type AidValues = z.infer<typeof aidSchema>

export const emptyAid = (): AidValues => ({
  categoryId: '',
  value: '',
  aidDate: today(),
  visibility: 'public',
  description: '',
  notes: '',
})
