import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { VisibilityBadge } from '@/aid/aid-parts'
import { Badge } from '@/components/ui/badge'
import { formatDateTime, formatDay, formatNumber } from '@/lib/format'
import { today } from '@/aid/schemas'
import { localName } from '@/lib/local-name'
import {
  type Distribution,
  type DistributionRow,
  type DistributionStatus,
  type Listed,
  measured,
} from './api'

const VARIANT = { open: 'info', closed: 'neutral', cancelled: 'destructive' } as const

export function DistributionStatusBadge({ status }: { status: DistributionStatus }) {
  const { t } = useTranslation()
  return <Badge variant={VARIANT[status]}>{t(`distributions.status.${status}`)}</Badge>
}

/** The time, or only the day when it was entered afterwards. */
export const receivedAt = ({ at, aid }: NonNullable<Listed['received']>) =>
  today(new Date(at)) === aid.aidDate ? formatDateTime(at) : formatDay(aid.aidDate)

/** How many received on each day, once there is more than one. */
export function DistributionDays({ item: { days } }: { item: Distribution }) {
  const { t } = useTranslation()
  if (days.length < 2) return null
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
      <span>{t('distributions.byDay')}</span>
      {days.map(({ date, received }) => (
        <span key={date}>
          <bdi>{formatDay(date)}</bdi>: <b>{formatNumber(received)}</b>
        </span>
      ))}
    </p>
  )
}

/** When, where and what each person gets, on one line. */
export function DistributionFacts({ item }: { item: DistributionRow }) {
  const { t } = useTranslation()
  const facts = [
    ...new Set([
      t('distributions.from', { date: formatDay(item.date) }),
      item.place,
      localName(item.category),
      item.description,
      t('distributions.each', { value: measured(t, item.category, item.value) }),
    ]),
  ].filter(Boolean)
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
      {/* Each part on its own, so Arabic names do not pull a number out of place in English */}
      <span>
        {facts.map((fact, i) => (
          <Fragment key={fact}>
            {i > 0 && ' · '}
            <bdi>{fact}</bdi>
          </Fragment>
        ))}
      </span>
      {item.visibility === 'private' && <VisibilityBadge visibility="private" />}
    </p>
  )
}
