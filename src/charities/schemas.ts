import { z } from 'zod'
import { optionalText, phone, requiredText } from '@/lib/fields'
import { newUserSchema } from '@/users/schemas'

/** Same rules as the API (backend-core: charities/charities.schemas.ts), with messages. */
export const charitySchema = z.object({
  nameAr: requiredText(200),
  nameEn: optionalText(200),
  licenseNumber: requiredText(50),
  phone,
  email: z.union([z.literal(''), z.email()], 'validation.email'),
  districtId: requiredText(36),
  address: optionalText(300),
})
export type CharityValues = z.infer<typeof charitySchema>

export const emptyCharity: CharityValues = {
  nameAr: '',
  nameEn: '',
  licenseNumber: '',
  phone: '',
  email: '',
  districtId: '',
  address: '',
}

export const newCharitySchema = charitySchema.extend({ owner: newUserSchema })
