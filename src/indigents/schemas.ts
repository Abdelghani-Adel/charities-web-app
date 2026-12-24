import { z } from 'zod'
import { amount, optionalText, phone as anyPhone, requiredText } from '@/lib/fields'
import { cleanNationalId, readNationalId } from '@/lib/national-id'
import { toLatinDigits, toNumber } from '@/lib/text'
import type { Indigent, IndigentBody, IndigentChanges, IndigentStatus, MaritalStatus } from './api'

export const nationalId = z
  .string()
  .trim()
  .min(1, 'validation.required')
  .refine((v) => !v || readNationalId(v) !== null, 'validation.nationalId')

/** The registry keeps a phone as its digits, at most 15 (backend-core: normalizePhone). */
const phone = anyPhone.refine((v) => {
  const digits = toLatinDigits(v).replace(/[\s()-]/g, '').replace(/^(\+|00)20/, '0')
  return !v || /^\+?\d{5,15}$/.test(digits)
}, 'validation.phone')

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
  monthlyIncome: amount(0, 9_999_999),
  healthConditions: optionalText(1000),
  needsDescription: optionalText(2000),
  consentGiven: z.boolean().refine((v) => v, 'validation.consent'),
  /** These two belong to edits only */
  status: z.string(),
  reason: z.string(),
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
  status: '',
  reason: '',
}

/**
 * For an edit of someone registered. Imported people may lack a phone, an area
 * or a type: that may stay so, but an edit cannot empty them.
 */
export const editSchema = (before: IndigentValues, reasonRequired: boolean) =>
  indigentSchema.extend({
    phone: before.phone ? phone : z.union([z.literal(''), phone], 'validation.phone'),
    districtId: before.districtId ? requiredText(36) : z.string(),
    typeIds: before.typeIds.length ? indigentSchema.shape.typeIds : z.array(z.string()),
    consentGiven: z.boolean(),
    reason: reasonRequired ? requiredText(1000) : z.string(),
  })

export function toBody(all: IndigentValues): IndigentBody {
  const { phone, otherPhone, status: _status, reason: _reason, ...values } = all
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
  status: '',
  reason: '',
})

/** A registered person as form values, with a returned edit request's changes over them. */
export const toEditValues = (
  person: Indigent,
  request?: { after: IndigentChanges; reason: string },
): IndigentValues => {
  const { status, ...body } = {
    ...person,
    districtId: person.district?.id ?? null,
    typeIds: person.types.map((type) => type.id),
    ...request?.after,
  }
  return { ...toValues(body), status, reason: request?.reason ?? '' }
}

export const sameValue = (a: string | boolean | string[], b: string | boolean | string[]) =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((one) => b.includes(one))
    : a === b

/** Only what differs from the person's present values, so nothing else is overwritten. */
export function toChanges(values: IndigentValues, person: Indigent): IndigentChanges {
  const before = toEditValues(person)
  const { consentGiven: _, ...body } = toBody(values)
  const all: IndigentChanges = {
    ...body,
    // The form shows two phones; any others stay
    phones: [...body.phones, ...person.phones.slice(2)],
    status: values.status as IndigentStatus,
  }
  const differs = (name: keyof IndigentValues) => !sameValue(values[name], before[name])
  return Object.fromEntries(
    Object.entries(all).filter(([key]) =>
      key === 'phones'
        ? differs('phone') || differs('otherPhone')
        : differs(key as keyof IndigentValues),
    ),
  )
}
