import { cn } from 'cn'
import { Banknote, Clock, GraduationCap, HandHeart, House, Stethoscope } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { today } from '@/aid/schemas'
import { Badge } from '@/components/ui/badge'
import { formatNumber } from '@/lib/format'
import type { CaseStatus, CaseType, FundraisingCase } from './api'

/** For the card of a campaign in a list and the one on its page: the first turns into the second. */
export const caseMorph = (id: string) => ({
  viewTransitionName: `case-${id}`,
  viewTransitionClass: 'case',
})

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

const ICON = {
  medical: Stethoscope,
  housing: House,
  education: GraduationCap,
  debts: Banknote,
  other: HandHeart,
} as const

/** What the money is for, at a glance. The type is written beside it, so this is not read. */
export function CaseTypeIcon({ type }: { type: CaseType }) {
  const Icon = ICON[type]
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"
    >
      <Icon className="size-5" />
    </span>
  )
}

/** Days left from which a campaign counts as urgent */
const SOON = 14

/** How long an open campaign has left, or that its deadline passed before the money was there. */
export function DeadlineBadge({ item }: { item: FundraisingCase }) {
  const { t } = useTranslation()
  if (item.status !== 'open' || !item.deadline) return null
  const days = Math.round((Date.parse(item.deadline) - Date.parse(today())) / 86_400_000)
  return (
    <Badge variant={days <= SOON ? 'warning' : 'neutral'}>
      <Clock />
      {days < 0
        ? t('fundraising.overdue')
        : t('fundraising.daysLeft', { count: days, shown: formatNumber(days) })}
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
  // To the piastre, without what subtracting fractions leaves behind
  const left = Math.round((item.targetAmount - item.raised) * 100) / 100
  return (
    <div className="flex flex-col gap-2">
      {item.status === 'open' && left > 0 && (
        <b className={large ? 'text-2xl' : 'text-base'}>
          {t('fundraising.left', { amount: formatNumber(left) })}
        </b>
      )}
      <div aria-hidden className={cn('rounded-full bg-muted', large ? 'h-3.5' : 'h-2.5')}>
        <div
          className={cn(
            'h-full rounded-full',
            percent >= 100 ? 'bg-success' : 'bg-primary',
            large && 'transition-[width] duration-400 ease-[cubic-bezier(0.23,1,0.32,1)]',
          )}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className={cn(!large && 'text-xs text-muted-foreground')}>
          {t('fundraising.raised', { amount: formatNumber(item.raised) })}
        </span>
        <span className={cn(!large && 'text-xs text-muted-foreground')}>
          {t('fundraising.progress', {
            percent: formatNumber(percent),
            amount: formatNumber(item.targetAmount),
          })}
        </span>
      </div>
    </div>
  )
}
