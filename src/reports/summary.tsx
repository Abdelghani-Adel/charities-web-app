import { useQuery } from '@tanstack/react-query'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Card } from '@/components/ui/card'
import { formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { type Figures, type ReportFilters, type Side, summaryQuery } from './api'
import { MonthChart } from './month-chart'
import type { Days } from './period'
import { useWhole } from './print'
import { localRows, ReportTable, useRows } from './report-table'

/** To one decimal */
export const percent = (part: number, whole: number) =>
  formatNumber(whole ? Math.round((part / whole) * 1000) / 10 : 0)

/** The main figures against the period before, the months, and the categories. */
export function Summary({
  side,
  filters,
  before,
}: {
  side: Side
  filters: ReportFilters
  before: Required<Days> | undefined
}) {
  const { t } = useTranslation()
  const rows = useRows(['times', 'money'], '-times')
  const { data, error, isPlaceholderData } = useQuery(
    summaryQuery(side, { ...filters, compareFrom: before?.from, compareTo: before?.to }),
  )
  const whole = useWhole(!!data && !isPlaceholderData)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  const { figures } = data

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-1 gap-4 min-[24rem]:grid-cols-2 shell:grid-cols-4 print:grid-cols-4 print:gap-2">
        {(['times', 'people', 'money', 'overridden'] as const).map((key) => (
          <Card key={key} className="gap-1 px-5 py-4 print:p-3">
            <dt className="text-xs text-muted-foreground">{t(`reports.figures.${key}`)}</dt>
            <dd className="text-xl font-bold print:text-base">
              {key === 'money'
                ? t('common.egp', { amount: formatNumber(figures.money) })
                : key === 'overridden' && figures.times
                  ? t('reports.figures.share', {
                      shown: formatNumber(figures.overridden),
                      percent: percent(figures.overridden, figures.times),
                    })
                  : formatNumber(figures[key])}
            </dd>
            {data.before && (
              <dd className="text-xs text-muted-foreground">
                <Change now={figures} before={data.before} figure={key} />
              </dd>
            )}
          </Card>
        ))}
      </dl>
      <MonthChart months={data.months} days={filters} />
      <Card className="gap-0 py-0">
        <h2 className="px-6 py-4 text-base font-semibold">{t('reports.byCategory')}</h2>
        <ReportTable
          columns={[
            {
              key: 'category',
              label: t('reports.columns.category'),
              cell: (row) => <b className="font-semibold">{localName(row)}</b>,
            },
            {
              key: 'times',
              label: t('reports.columns.times'),
              sorts: true,
              cell: (row) => formatNumber(row.times),
            },
            {
              key: 'share',
              label: t('reports.columns.share'),
              cell: (row) => `${percent(row.times, figures.times)}%`,
            },
            {
              key: 'money',
              label: t('reports.columns.money'),
              sorts: true,
              cell: (row) => (row.unitType === 'money' ? formatNumber(row.money) : '—'),
            },
          ]}
          data={localRows(data.categories, rows, whole)}
          rows={rows}
          whole={whole}
          rowKey={(row) => row.id}
          empty={t('reports.empty')}
        />
      </Card>
    </div>
  )
}

/** Said in words, without calling it good or bad: more aid may be either. */
function Change({
  now,
  before,
  figure,
}: {
  now: Figures
  before: Figures
  figure: keyof Figures
}) {
  const { t } = useTranslation()
  const [is, was] = [now[figure], before[figure]]
  if (is === was) return t('reports.figures.same')
  if (!was) return t('reports.figures.none')
  const Icon = is > was ? TrendingUp : TrendingDown
  return (
    <span className="flex items-center gap-1">
      <Icon aria-hidden className="size-3.5 shrink-0 rtl:-scale-x-100" />
      {t(`reports.figures.${is > was ? 'up' : 'down'}`, {
        percent: formatNumber(Math.round((Math.abs(is - was) / was) * 100)),
        before: formatNumber(was),
      })}
    </span>
  )
}
