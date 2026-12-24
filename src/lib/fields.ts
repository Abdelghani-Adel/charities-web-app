import { z } from 'zod'
import { toLatinDigits, toNumber } from './text'

/** Form fields with the API's rules (backend-core: common/fields.ts); messages are i18n keys. */
export const optionalText = (max: number) => z.string().trim().max(max, 'validation.tooLong')

export const requiredText = (max: number) => optionalText(max).min(1, 'validation.required')

export const phone = requiredText(20).refine(
  (v) => !v || /^\+?[0-9][0-9 ()-]{4,19}$/.test(toLatinDigits(v)),
  'validation.phone',
)

/** An amount typed as text, within the API's limits; empty is left to the caller. */
export const amount = (min: number, max: number) =>
  optionalText(20).superRefine((text, ctx) => {
    if (!text) return
    const n = toNumber(text)
    const message = !(n >= min)
      ? min
        ? 'validation.aidValue'
        : 'validation.number'
      : n > max
        ? 'validation.tooMuch'
        : Math.abs(n * 100 - Math.round(n * 100)) > 1e-4
          ? 'validation.decimals'
          : undefined
    if (message) ctx.addIssue({ code: 'custom', message })
  })

export const username = z
  .string()
  .trim()
  .regex(/^[a-z0-9][a-z0-9._-]{2,49}$/i, 'validation.username')
