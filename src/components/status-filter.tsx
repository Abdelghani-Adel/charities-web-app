import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/lib/format'

/** Buttons that filter a list by status, each with how many there are. */
export function StatusFilter<T extends string>({
  statuses,
  counts,
  label,
  value,
  onValueChange,
}: {
  statuses: readonly T[]
  counts: Record<T, number>
  label: (status: T) => string
  value: T | 'all'
  onValueChange: (status: T | 'all') => void
}) {
  const { t } = useTranslation()
  const all = statuses.reduce((sum, status) => sum + counts[status], 0)
  return (
    <div role="group" aria-label={t('requests.filter')} className="me-auto flex flex-wrap gap-1">
      {(['all', ...statuses] as const).map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={value === status}
          className="rounded-lg px-3 py-1.5 font-medium text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary-soft aria-pressed:text-primary"
          onClick={() => onValueChange(status)}
        >
          {status === 'all' ? t('requests.all') : label(status)} (
          {formatNumber(status === 'all' ? all : counts[status])})
        </button>
      ))}
    </div>
  )
}
