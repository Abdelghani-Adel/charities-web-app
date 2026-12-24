import { cn } from 'cn'
import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { today } from '@/aid/schemas'
import { Badge } from '@/components/ui/badge'
import { formatNumber } from '@/lib/format'
import type { CaseStatus, FundraisingCase } from './api'

const VARIANT = {
  open: 'info',
  funded: 'success',
  closed: 'neutral',
  cancelled: 'neutral',
} as const

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const { t } = useTranslation()
  return <Badge variant={VARIANT[status]}>{t(`fundraising.status.${status}`)}</Badge>
}

/** Says that the deadline passed before the money was there. */
export function OverdueBadge({ item }: { item: FundraisingCase }) {
  const { t } = useTranslation()
  if (item.status !== 'open' || !item.deadline || item.deadline >= today()) return null
  return (
    <Badge variant="warning">
      <Clock />
      {t('fundraising.overdue')}
    </Badge>
  )
}

/** Rounded down, so that only a case that has it all says 100%. */
const percentOf = ({ raised, targetAmount }: FundraisingCase) =>
  Math.floor((raised / targetAmount) * 100)

/** How much of the target is there. The numbers are written out, so the bar itself is not read. */
export function CaseProgress({ item, large = false }: { item: FundraisingCase; large?: boolean }) {
  const { t } = useTranslation()
  const percent = percentOf(item)
  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden className={cn('rounded-full bg-muted', large ? 'h-3.5' : 'h-2')}>
        <div
          className={cn(
            'h-full rounded-full bg-primary',
            // On the campaign's own page a new contribution is seen arriving. Lists stay still
            large && 'transition-[width] duration-400 ease-[cubic-bezier(0.23,1,0.32,1)]',
          )}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className={cn(!large && 'text-xs text-muted-foreground')}>
          {t('fundraising.raised', { amount: formatNumber(item.raised) })}
        </span>
        <b className={cn(!large && 'text-xs')}>
          {t('fundraising.progress', {
            percent: formatNumber(percent),
            amount: formatNumber(item.targetAmount),
          })}
        </b>
      </div>
    </div>
  )
}
