import { cn } from 'cn'
import { parseAsStringLiteral, useQueryState } from 'nuqs'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card } from '@/components/ui/card'
import { formatCompact, formatMonth, formatMonthName, formatNumber } from '@/lib/format'
import type { ReportSummary } from './api'
import type { Days } from './period'

const MEASURES = ['times', 'money'] as const
/** With more columns than this, only the highest and the last have their number written out */
const LABELLED = 13

/** Aid of each whole month as columns. Months outside the period are paler: they are there to compare. */
export function MonthChart({ months, days }: { months: ReportSummary['months']; days: Days }) {
  const { t } = useTranslation()
  const [chosen, setMeasure] = useQueryState('chart', parseAsStringLiteral(MEASURES))
  const measure = chosen ?? 'times'
  const [pointed, setPointed] = useState<string | null>(null)

  const inside = (month: string) =>
    (!days.from || month >= days.from.slice(0, 7)) && (!days.to || month <= days.to.slice(0, 7))
  const mixed = months.some((one) => !inside(one.month)) && months.some((one) => inside(one.month))
  const most = Math.max(...months.map((one) => one[measure]))
  const highest = months.findLastIndex((one) => one[measure] === most)
  const read = months.find((one) => one.month === pointed) ?? months.at(-1)
  const inWords = ({ month, times, money }: (typeof months)[number]) =>
    [
      formatMonth(month),
      t('aid.total', { count: times, shown: formatNumber(times) }),
      t('common.egp', { amount: formatNumber(money) }),
    ].join(' · ')

  return (
    <Card className="break-inside-avoid gap-4 px-6 print:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{t('reports.chart.title')}</h2>
        <div
          role="group"
          aria-label={t('reports.chart.label')}
          className="flex rounded-lg bg-muted p-1 print:hidden"
        >
          {MEASURES.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === measure}
              className="rounded-md px-3 py-1 text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-foreground aria-pressed:shadow-xs"
              onClick={() => void setMeasure(key === 'times' ? null : key)}
            >
              {t(`reports.chart.${key}`)}
            </button>
          ))}
        </div>
        <span className="hidden text-xs print:inline">{t(`reports.chart.${measure}`)}</span>
      </div>
      <p className="font-medium print:hidden" aria-live="polite">
        {read && inWords(read)}
      </p>
      <ol
        className="flex items-end gap-0.5 sm:gap-2"
        onPointerLeave={() => setPointed(null)}
      >
        {months.map((one, i) => {
          const { month } = one
          const labelled =
            months.length <= LABELLED || i === highest || i === months.length - 1
          return (
            <li key={month} className="min-w-0 flex-1">
              <button
                type="button"
                aria-label={inWords(one)}
                className="group flex w-full flex-col items-center gap-1 rounded-md text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                onPointerEnter={() => setPointed(month)}
                onFocus={() => setPointed(month)}
                onClick={() => setPointed(month)}
              >
                <span className="flex h-44 w-full flex-col items-center justify-end gap-1 border-b print:h-32">
                  {labelled && !!one[measure] && (
                    <span className="hidden whitespace-nowrap sm:inline">
                      {formatCompact(one[measure])}
                    </span>
                  )}
                  <span
                    className={cn(
                      'w-full max-w-10 rounded-t-sm transition-[height] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:opacity-80',
                      inside(month) ? 'bg-primary' : 'bg-primary/35',
                    )}
                    // Leaves room above the highest for its number
                    style={{ height: `${most ? (one[measure] / most) * 85 : 0}%` }}
                  />
                </span>
                {months.length <= LABELLED ? (
                  <>
                    <span className="hidden sm:inline">{formatMonthName(month)}</span>
                    <span className="sm:hidden">{Number(month.slice(5))}</span>
                    <span className="h-4 text-muted-foreground">
                      {(i === 0 || month.endsWith('-01')) && month.slice(0, 4)}
                    </span>
                  </>
                ) : (
                  <span className="h-4 text-muted-foreground">
                    {month.endsWith('-01') && month.slice(0, 4)}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {mixed &&
          (['inside', 'outside'] as const).map((key) => (
            <span key={key} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn('size-3 rounded-sm', key === 'inside' ? 'bg-primary' : 'bg-primary/35')}
              />
              {t(`reports.chart.${key}`)}
            </span>
          ))}
        <span>{t('reports.chart.whole')}</span>
      </div>
    </Card>
  )
}
