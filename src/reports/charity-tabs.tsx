import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AidNotes, AidValue, VisibilityBadge } from '@/aid/aid-parts'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Card } from '@/components/ui/card'
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { peopleQuery, type ReportFilters, recordsQuery } from './api'
import { usePrinting, useWhole } from './print'
import { ReportTable, useRows } from './report-table'

function Person({ id, name }: { id: string; name: string }) {
  return (
    <Link
      to="/charity/indigents/$indigentId"
      params={{ indigentId: id }}
      className="font-semibold text-primary hover:underline print:text-foreground"
    >
      {name}
    </Link>
  )
}

/** Everyone the charity helped. */
export function PeopleTab({ filters }: { filters: ReportFilters }) {
  const { t } = useTranslation()
  const rows = useRows(['times', 'money', 'lastAid'], '-times')
  const printing = usePrinting()
  const { data, error, isPlaceholderData } = useQuery(
    peopleQuery({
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
      <ReportTable
        columns={[
          {
            key: 'person',
            label: t('reports.columns.person'),
            cell: (row) => <Person id={row.id} name={row.fullName} />,
          },
          {
            key: 'area',
            label: t('reports.columns.area'),
            cell: (row) => (row.district ? localName(row.district) : '—'),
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
        ]}
        data={data}
        rows={rows}
        whole={whole}
        rowKey={(row) => row.id}
        empty={t('reports.empty')}
      />
    </Card>
  )
}

/** The aid behind the totals. Cancelled aid is not among it. */
export function RecordsTab({ filters }: { filters: ReportFilters }) {
  const { t } = useTranslation()
  const rows = useRows(['aidDate', 'amount'], '-aidDate')
  const printing = usePrinting()
  const { data, error, isPlaceholderData } = useQuery(
    recordsQuery({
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
      <ReportTable
        columns={[
          {
            key: 'aidDate',
            label: t('reports.columns.date'),
            sorts: true,
            cell: (row) => formatDay(row.aidDate),
          },
          {
            key: 'person',
            label: t('reports.columns.person'),
            cell: (row) => <Person id={row.indigent.id} name={row.indigent.fullName} />,
          },
          {
            key: 'category',
            label: t('reports.columns.category'),
            cell: (row) => localName(row.category),
          },
          {
            key: 'amount',
            label: t('reports.columns.value'),
            sorts: true,
            cell: (row) => <AidValue aid={row} />,
          },
          {
            key: 'visibility',
            label: t('reports.columns.visibility'),
            cell: (row) => <VisibilityBadge visibility={row.visibility} />,
          },
          {
            key: 'notes',
            label: t('reports.columns.notes'),
            cell: (row) => <AidNotes aid={row} />,
          },
        ]}
        data={data}
        rows={rows}
        whole={whole}
        rowKey={(row) => row.id}
        empty={t('reports.empty')}
      />
    </Card>
  )
}
