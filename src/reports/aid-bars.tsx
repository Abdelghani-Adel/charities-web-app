import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/lib/format'
import type { AidTotals } from './api'

/** How often aid was given per row, as bars. The numbers are written out, so the bars only compare. */
export function AidBars({
  title,
  rows,
}: {
  title: string
  rows: (AidTotals & { key: string; label: string })[]
}) {
  const { t } = useTranslation()
  const most = Math.max(...rows.map((row) => row.times), 1)
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-base font-semibold">{title}</h3>
      <ul className="flex flex-col gap-3">
        {rows.map(({ key, label, times, money }) => (
          <li key={key} className="flex break-inside-avoid flex-col gap-1">
            <div className="flex justify-between gap-3">
              <span>{label}</span>
              <span className="text-end">
                <b>{t('aid.total', { count: times, shown: formatNumber(times) })}</b>
                {!!money && (
                  <span className="text-muted-foreground">
                    {' · '}
                    {t('common.egp', { amount: formatNumber(money) })}
                  </span>
                )}
              </span>
            </div>
            <div aria-hidden className="h-2 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(times / most) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
