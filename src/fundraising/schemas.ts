import { z } from 'zod'
import { today } from '@/aid/schemas'
import { optionalText, requiredText } from '@/lib/fields'
import { toNumber } from '@/lib/text'

/** Same rules as the API (backend-core: fundraising/fundraising.schemas.ts), with messages. */
const money = (min: number) =>
  requiredText(20).refine((text) => {
    const amount = toNumber(text)
    return !text || (amount >= min && amount <= 99_999_999)
  }, 'validation.aidValue')

/** A deadline that has passed may stay as it is, but not be chosen. */
export const caseSchema = (current: string) =>
  z.object({
    title: requiredText(120),
    caseType: requiredText(20),
    targetAmount: money(1),
    deadline: z
      .string()
      .refine((day) => !day || day === current || day >= today(), 'validation.comingDate'),
    description: requiredText(2000),
  })
export type CaseValues = z.infer<ReturnType<typeof caseSchema>>

export const contributionSchema = z.object({
  source: z.enum(['charity', 'donor']),
  sourceName: optionalText(120),
  amount: money(0.01),
  contributionDate: requiredText(10).refine(
    (day) => !day || (day >= '2000-01-01' && day <= today()),
    'validation.pastDate',
  ),
  notes: optionalText(500),
})
export type ContributionValues = z.infer<typeof contributionSchema>

export const closeSchema = z.object({
  outcome: z.enum(['closed', 'cancelled']),
  note: requiredText(1000),
})
