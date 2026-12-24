import { cn } from 'cn'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { ageOn } from '@/lib/national-id'
import type { EditSide, IndigentData } from './api'

type Facts = EditSide & Partial<Pick<IndigentData, 'birthDate' | 'gender' | 'consentGiven'>>

const FACTS = [
  'fullName',
  'nationalId',
  'birthDate',
  'gender',
  'phones',
  'maritalStatus',
  'types',
  'area',
  'address',
  'dependentsCount',
  'occupation',
  'monthlyIncome',
  'healthConditions',
  'needsDescription',
  'consentGiven',
] as const
type Fact = (typeof FACTS)[number] | 'status'

/** One fact as text; nothing when it is empty. */
function factText(t: TFunction, fact: Fact, data: Facts): string | null | undefined {
  switch (fact) {
    case 'birthDate':
      return (
        data.birthDate &&
        `${formatDay(data.birthDate)} (${t('indigents.age', { count: ageOn(data.birthDate) })})`
      )
    case 'gender':
      return data.gender && t(`indigents.gender.${data.gender}`)
    case 'phones':
      return data.phones?.join(' / ')
    case 'maritalStatus':
      return (
        data.maritalStatus &&
        // Arabic has a form for each; without a gender it falls back to both
        t(`indigents.marital.${data.maritalStatus}`, { context: data.gender })
      )
    case 'types':
      return data.types?.map(localName).join(t('common.comma'))
    case 'area':
      return data.district && localName(data.district)
    case 'dependentsCount':
      return data.dependentsCount?.toString()
    case 'monthlyIncome':
      return data.monthlyIncome == null
        ? null
        : t('common.egp', { amount: formatNumber(data.monthlyIncome) })
    case 'consentGiven':
      return t(data.consentGiven ? 'common.yes' : 'common.no')
    case 'status':
      return data.status && t(`indigents.status.${data.status}`)
    default:
      return data[fact]
  }
}

/** A fact's text, or a dash when it is empty. */
export function FactValue({ fact, data }: { fact: Fact; data: Facts }) {
  const { t } = useTranslation()
  const value = factText(t, fact, data)
  if (!value) return '—'
  return fact === 'nationalId' || fact === 'phones' ? <bdi dir="ltr">{value}</bdi> : value
}

/** What is known about a person. Empty fields stay visible, so a reviewer sees what is missing. */
export function IndigentFacts({
  data,
  only = FACTS,
}: {
  data: Omit<IndigentData, 'districtId' | 'typeIds'>
  /** Everything when left out */
  only?: readonly (typeof FACTS)[number][]
}) {
  const { t } = useTranslation()
  return (
    <dl className="grid gap-x-8 gap-y-4 shell:grid-cols-2 print:grid-cols-2">
      {only.map((fact) => (
        <div
          key={fact}
          className={cn('flex flex-col gap-0.5', fact === 'needsDescription' && 'shell:col-span-2')}
        >
          <dt className="text-xs text-muted-foreground">{t(`indigents.fields.${fact}`)}</dt>
          <dd className="font-medium break-words whitespace-pre-line">
            <FactValue fact={fact} data={data} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
