import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { VisibilityBadge } from '@/aid/aid-parts'
import { Badge } from '@/components/ui/badge'
import { formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { type DistributionRow, type DistributionStatus, measured } from './api'

const VARIANT = { open: 'info', closed: 'neutral', cancelled: 'destructive' } as const

export function DistributionStatusBadge({ status }: { status: DistributionStatus }) {
  const { t } = useTranslation()
  return <Badge variant={VARIANT[status]}>{t(`distributions.status.${status}`)}</Badge>
}

/** When, where and what each person gets, on one line. */
export function DistributionFacts({ item }: { item: DistributionRow }) {
  const { t } = useTranslation()
  const facts = [
    ...new Set([
      formatDay(item.date),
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
