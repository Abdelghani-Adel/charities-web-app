import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { AidValue } from '@/aid/aid-parts'
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { areasQuery, charitiesQuery, duplicatesQuery, type ReportFilters } from './api'
import { usePrinting, useWhole } from './print'
import { localRows, ReportTable, useRows } from './report-table'
import { percent } from './summary'

/** The charities side by side, those that gave nothing too. */
export function CharitiesTab({ filters }: { filters: ReportFilters }) {
  const { t } = useTranslation()
  const rows = useRows(['times', 'people', 'money', 'overridden'], '-times')
  const { data, error, isPlaceholderData } = useQuery(charitiesQuery(filters))
  const whole = useWhole(!!data && !isPlaceholderData)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  // Ordered by the share, as a charity that gives more also overrides more
  const table = data.map((row) => ({
    ...row,
    count: row.overridden,
    overridden: row.times ? row.overridden / row.times : 0,
  }))
  return (
    <Card className="gap-0 py-0">
      <ReportTable
        columns={[
          {
            key: 'charity',
            label: t('reports.columns.charity'),
            cell: (row) => <b className="font-semibold">{localName(row)}</b>,
          },
          {
            key: 'times',
            label: t('reports.columns.times'),
            sorts: true,
            cell: (row) => formatNumber(row.times),
          },
          {
            key: 'people',
            label: t('reports.columns.people'),
            sorts: true,
            cell: (row) => formatNumber(row.people),
          },
          {
            key: 'money',
            label: t('reports.columns.money'),
            sorts: true,
            cell: (row) => formatNumber(row.money),
          },
          {
            key: 'overridden',
            label: t('reports.columns.overridden'),
            sorts: true,
            cell: (row) =>
              row.count
                ? t('reports.figures.share', {
                    shown: formatNumber(row.count),
                    percent: percent(row.count, row.times),
                  })
                : '—',
          },
        ]}
        data={localRows(table, rows, whole)}
        rows={rows}
        whole={whole}
        rowKey={(row) => row.id}
        empty={t('reports.empty')}
      />
    </Card>
  )
}

/** People on the list against people helped, the least reached areas first. */
export function AreasTab({ filters }: { filters: ReportFilters }) {
  const { t } = useTranslation()
  const rows = useRows(['listed', 'people', 'coverage', 'times', 'money'], 'coverage')
  const { data, error, isPlaceholderData } = useQuery(areasQuery(filters))
  const whole = useWhole(!!data && !isPlaceholderData)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  const listed = data.reduce((sum, row) => sum + row.listed, 0)
  const people = data.reduce((sum, row) => sum + row.people, 0)
  const table = data.map((row) => ({ ...row, coverage: row.people / row.listed }))
  return (
    <Card className="gap-0 py-0">
      <p className="px-6 py-4 text-muted-foreground" aria-live="polite">
        {t('reports.areasNote', {
          people: formatNumber(people),
          listed: formatNumber(listed),
          percent: percent(people, listed),
        })}
      </p>
      <ReportTable
        columns={[
          {
            key: 'area',
            label: t('reports.columns.area'),
            cell: (row) => (
              <span className="flex flex-wrap items-center gap-2">
                <b className="font-semibold">{row.id ? localName(row) : t('reports.noArea')}</b>
                {row.coverage < people / listed / 2 && (
                  <Badge variant="warning">{t('reports.low')}</Badge>
                )}
              </span>
            ),
          },
          {
            key: 'listed',
            label: t('reports.columns.listed'),
            sorts: true,
            cell: (row) => formatNumber(row.listed),
          },
          {
            key: 'people',
            label: t('reports.columns.helped'),
            sorts: true,
            cell: (row) => formatNumber(row.people),
          },
          {
            key: 'coverage',
            label: t('reports.columns.coverage'),
            sorts: true,
            cell: (row) => `${percent(row.people, row.listed)}%`,
          },
          {
            key: 'times',
            label: t('reports.columns.times'),
            sorts: true,
            cell: (row) => formatNumber(row.times),
          },
          {
            key: 'money',
            label: t('reports.columns.money'),
            sorts: true,
            cell: (row) => formatNumber(row.money),
          },
        ]}
        data={localRows(table, rows, whole)}
        rows={rows}
        whole={whole}
        rowKey={(row) => row.id ?? ''}
        empty={t('reports.empty')}
      />
    </Card>
  )
}

/** Who got the same from several charities, with the reasons those wrote. */
export function DuplicatesTab({ filters }: { filters: ReportFilters }) {
  const { t } = useTranslation()
  const rows = useRows(['charities', 'times', 'money', 'lastAid'], '-charities')
  const printing = usePrinting()
  const { data, error, isPlaceholderData } = useQuery(
    duplicatesQuery({
      ...filters,
      sort: rows.sort,
      ...(printing ? { whole: true } : { page: rows.page }),
    }),
  )
  const whole = useWhole(!!data && !isPlaceholderData)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-1 px-6 py-4">
        {!!data.total && (
          <p className="font-semibold" aria-live="polite">
            {t('reports.duplicatesCount', {
              people: formatNumber(data.people),
              cases: formatNumber(data.total),
              money: formatNumber(data.money),
            })}
            {!!data.unexplained &&
              ` · ${t('reports.unexplained', { shown: formatNumber(data.unexplained) })}`}
          </p>
        )}
        <p className="text-muted-foreground">{t('reports.duplicatesNote')}</p>
      </div>
      <ReportTable
        columns={[
          {
            key: 'person',
            label: t('reports.columns.person'),
            cell: ({ person }) => (
              <>
                <Link
                  to="/admin/indigents/$indigentId"
                  params={{ indigentId: person.id }}
                  className="font-semibold text-primary hover:underline print:text-foreground"
                >
                  {person.fullName}
                </Link>
                <span className="block text-xs text-muted-foreground">
                  {person.district ? localName(person.district) : t('reports.noArea')}
                </span>
              </>
            ),
          },
          {
            key: 'category',
            label: t('reports.columns.category'),
            cell: (row) => localName(row.category),
          },
          {
            key: 'charities',
            label: t('reports.columns.charities'),
            sorts: true,
            cell: (row) => formatNumber(row.charities),
          },
          {
            key: 'times',
            label: t('reports.columns.times'),
            sorts: true,
            cell: (row) => formatNumber(row.times),
          },
          {
            key: 'money',
            label: t('reports.columns.money'),
            sorts: true,
            cell: (row) => (row.money ? formatNumber(row.money) : '—'),
          },
          {
            key: 'lastAid',
            label: t('reports.columns.lastAid'),
            sorts: true,
            cell: (row) => formatDay(row.lastAid),
          },
          {
            key: 'given',
            label: t('reports.columns.given'),
            cell: (row) => (
              <ul className="flex min-w-70 flex-col gap-2 whitespace-normal print:min-w-0">
                {row.aid.map((one) => (
                  <li key={one.id}>
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span>{formatDay(one.aidDate)}</span>
                      <b className="font-semibold">{localName(one.charity)}</b>
                      <AidValue aid={one} />
                      {one.visibility === 'private' && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Lock aria-hidden className="size-3" />
                          {t('reports.private')}
                        </span>
                      )}
                    </span>
                    {one.duplicateOverrideReason && (
                      <span className="block text-xs text-muted-foreground">
                        {t('aid.overridden')}: {one.duplicateOverrideReason}
                      </span>
                    )}
                  </li>
                ))}
                {row.aid.every((one) => !one.duplicateOverrideReason) && (
                  <li className="text-xs text-warning">{t('reports.noReason')}</li>
                )}
              </ul>
            ),
          },
        ]}
        data={data}
        rows={rows}
        whole={whole}
        rowKey={(row) => row.id}
        empty={t('reports.noDuplicates')}
      />
    </Card>
  )
}
