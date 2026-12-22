import { z } from 'zod'
import { toLatinDigits } from './text'

/** Form fields with the API's rules (backend-core: common/fields.ts); messages are i18n keys. */
export const optionalText = (max: number) => z.string().trim().max(max, 'validation.tooLong')

export const requiredText = (max: number) => optionalText(max).min(1, 'validation.required')

export const phone = requiredText(20).refine(
  (v) => !v || /^\+?[0-9][0-9 ()-]{4,19}$/.test(toLatinDigits(v)),
  'validation.phone',
)

export const username = z
  .string()
  .trim()
  .regex(/^[a-z0-9][a-z0-9._-]{2,49}$/i, 'validation.username')
