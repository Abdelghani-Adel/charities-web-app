import { z } from 'zod'
import { newPassword } from '@/auth/password-schema'
import { toLatinDigits } from '@/lib/text'

const optional = (max: number) => z.string().trim().max(max, 'validation.tooLong')
const required = (max: number) => optional(max).min(1, 'validation.required')
const phone = required(20).refine(
  (v) => !v || /^\+?[0-9][0-9 ()-]{4,19}$/.test(toLatinDigits(v)),
  'validation.phone',
)

/** Same rules as the API (backend-core: charities/charities.schemas.ts), with messages. */
export const charitySchema = z.object({
  nameAr: required(200),
  nameEn: optional(200),
  licenseNumber: required(50),
  phone,
  email: z.union([z.literal(''), z.email()], 'validation.email'),
  area: optional(100),
  address: optional(300),
})
export type CharityValues = z.infer<typeof charitySchema>

export const emptyCharity: CharityValues = {
  nameAr: '',
  nameEn: '',
  licenseNumber: '',
  phone: '',
  email: '',
  area: '',
  address: '',
}

export const newCharitySchema = charitySchema.extend({
  owner: z
    .object({
      fullName: required(200),
      phone,
      username: z
        .string()
        .trim()
        .regex(/^[a-z0-9][a-z0-9._-]{2,49}$/i, 'validation.username'),
      password: z.string(),
    })
    .superRefine((owner, ctx) => {
      const result = newPassword(owner.username).safeParse(owner.password)
      if (!result.success)
        ctx.addIssue({
          code: 'custom',
          path: ['password'],
          message: result.error.issues[0].message,
        })
    }),
})
