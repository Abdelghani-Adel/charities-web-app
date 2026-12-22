import { z } from 'zod'
import { optionalText, phone, requiredText } from '@/lib/fields'
import { cleanNationalId, readNationalId } from '@/lib/national-id'
import { toLatinDigits } from '@/lib/text'
import type { IndigentBody, MaritalStatus } from './api'

export const nationalId = z
  .string()
  .trim()
  .min(1, 'validation.required')
  .refine((v) => !v || readNationalId(v) !== null, 'validation.nationalId')

const toNumber = (text: string) => Number(toLatinDigits(text).replace(/[\s,٬]/g, '').replace('٫', '.'))

/** A number typed as text; empty is allowed. */
const optionalNumber = (max: number, message: string, whole = false) =>
  z
    .string()
    .trim()
    .refine((v) => {
      if (!v) return true
      const n = toNumber(v)
      return n >= 0 && n <= max && (!whole || Number.isInteger(n))
    }, message)

/** Same rules as the API (backend-core: indigents/indigents.schemas.ts), with messages. */
export const indigentSchema = z.object({
  nationalId,
  fullName: requiredText(200),
  phone,
  otherPhone: z.union([z.literal(''), phone], 'validation.phone'),
  maritalStatus: z.string(),
  districtId: requiredText(36),
  typeIds: z.array(z.string()).min(1, 'validation.types'),
  address: optionalText(300),
  dependentsCount: optionalNumber(50, 'validation.dependents', true),
  occupation: optionalText(100),
  monthlyIncome: optionalNumber(9_999_999, 'validation.number'),
  healthConditions: optionalText(1000),
  needsDescription: optionalText(2000),
  consentGiven: z.boolean().refine((v) => v, 'validation.consent'),
})
export type IndigentValues = z.infer<typeof indigentSchema>

export const emptyIndigent: IndigentValues = {
  nationalId: '',
  fullName: '',
  phone: '',
  otherPhone: '',
  maritalStatus: '',
  districtId: '',
  typeIds: [],
  address: '',
  dependentsCount: '',
  occupation: '',
  monthlyIncome: '',
  healthConditions: '',
  needsDescription: '',
  consentGiven: false,
}

export function toBody({ phone, otherPhone, ...values }: IndigentValues): IndigentBody {
  const number = (text: string) => (text.trim() ? toNumber(text) : null)
  return {
    ...values,
    nationalId: cleanNationalId(values.nationalId),
    phones: [phone, otherPhone].filter(Boolean),
    maritalStatus: (values.maritalStatus || null) as MaritalStatus | null,
    dependentsCount: number(values.dependentsCount),
    monthlyIncome: number(values.monthlyIncome),
  }
}

export const toValues = (body: IndigentBody): IndigentValues => ({
  nationalId: body.nationalId,
  fullName: body.fullName,
  phone: body.phones[0] ?? '',
  otherPhone: body.phones[1] ?? '',
  maritalStatus: body.maritalStatus ?? '',
  districtId: body.districtId ?? '',
  typeIds: body.typeIds,
  address: body.address ?? '',
  dependentsCount: body.dependentsCount?.toString() ?? '',
  occupation: body.occupation ?? '',
  monthlyIncome: body.monthlyIncome?.toString() ?? '',
  healthConditions: body.healthConditions ?? '',
  needsDescription: body.needsDescription ?? '',
  consentGiven: body.consentGiven,
})
