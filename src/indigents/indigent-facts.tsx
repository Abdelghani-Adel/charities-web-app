import { cn } from 'cn'
import { useTranslation } from 'react-i18next'
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { ageOn } from '@/lib/national-id'
import type { IndigentData } from './api'

/** Everything known about a person. Empty fields stay visible, so a reviewer sees what is missing. */
export function IndigentFacts({ data }: { data: Omit<IndigentData, 'districtId' | 'typeIds'> }) {
  const { t } = useTranslation()
  const facts: { key: string; value?: string | null; ltr?: boolean; wide?: boolean }[] = [
    { key: 'fullName', value: data.fullName },
    { key: 'nationalId', value: data.nationalId, ltr: true },
    {
      key: 'birthDate',
      value: `${formatDay(data.birthDate)} (${t('indigents.age', { count: ageOn(data.birthDate) })})`,
    },
    { key: 'gender', value: t(`indigents.gender.${data.gender}`) },
    { key: 'phones', value: data.phones.join(' / '), ltr: true },
    {
      key: 'maritalStatus',
      value: data.maritalStatus && t(`indigents.marital.${data.maritalStatus}`),
    },
    { key: 'types', value: data.types.map(localName).join(t('common.comma')) },
    { key: 'area', value: data.district && localName(data.district) },
    { key: 'address', value: data.address },
    { key: 'dependentsCount', value: data.dependentsCount?.toString() },
    { key: 'occupation', value: data.occupation },
    {
      key: 'monthlyIncome',
      value:
        data.monthlyIncome === null
          ? null
          : t('common.egp', { amount: formatNumber(data.monthlyIncome) }),
    },
    { key: 'healthConditions', value: data.healthConditions },
    { key: 'needsDescription', value: data.needsDescription, wide: true },
    { key: 'consentGiven', value: t(data.consentGiven ? 'common.yes' : 'common.no') },
  ]
  return (
    <dl className="grid gap-x-8 gap-y-4 shell:grid-cols-2">
      {facts.map(({ key, value, ltr, wide }) => (
        <div key={key} className={cn('flex flex-col gap-0.5', wide && 'shell:col-span-2')}>
          <dt className="text-xs text-muted-foreground">{t(`indigents.fields.${key}`)}</dt>
          <dd className="font-medium break-words whitespace-pre-line">
            {value ? ltr ? <bdi dir="ltr">{value}</bdi> : value : '—'}
          </dd>
        </div>
      ))}
    </dl>
  )
}
