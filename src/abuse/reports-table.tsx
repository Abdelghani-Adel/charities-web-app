import { Link } from '@tanstack/react-router'
import { parseAsStringLiteral } from 'nuqs'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { areaOf, can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { ClearFilters } from '@/components/clear-filters'
import { Pager } from '@/components/pager'
import { PrintButton, PrintHeading, usePrintableList } from '@/components/printable-list'
import { StatusFilter } from '@/components/status-filter'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Card } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate, formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useFilters } from '@/lib/use-filters'
import {
  type AbuseReport,
  REPORT_STATUSES,
  REPORT_TYPES,
  reportsQuery,
  type ReportType,
} from './api'
import { ReportStatusBadge } from './report-status-badge'

const STATUSES = ['all', ...REPORT_STATUSES] as const

const COLUMNS = {
  /** The moderators' queue */
  inbox: ['person', 'status', 'type', 'charity', 'createdAt'],
  /** What the user's charity reported */
  mine: ['person', 'status', 'type', 'incidentDate', 'createdAt', 'by'],
  /** Every confirmed report */
  city: ['person', 'type', 'incidentDate', 'charity', 'reviewedAt'],
  /** One person's, in their file */
  person: ['status', 'type', 'charity', 'incidentDate', 'createdAt'],
} as const
export type ReportsView = keyof typeof COLUMNS

/** Abuse reports, as far as the user may see them. */
export function ReportsTable({ view, indigentId }: { view: ReportsView; indigentId?: string }) {
  const { t } = useTranslation()
  const user = useUser()
  const initial = view === 'inbox' ? 'pending' : 'all'
  const { filters, setFilters, page, paging, setPage } = useFilters({
    status: parseAsStringLiteral(STATUSES).withDefault(initial),
    type: parseAsStringLiteral(REPORT_TYPES),
  })
  // The city's list has confirmed reports only, so it takes no other status from the address
  const status = view === 'city' ? 'confirmed' : filters.status
  const list = usePrintableList(paging, (asked) =>
    reportsQuery({
      from: view === 'mine' ? 'own' : undefined,
      indigentId,
      status: status === 'all' ? undefined : status,
      type: filters.type ?? undefined,
      ...asked,
    }),
  )
  const { data, error } = list
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  const filtered = filters.type !== null || (view !== 'city' && filters.status !== initial)
  const columns = COLUMNS[view]
  const cells: Record<(typeof columns)[number], (report: AbuseReport) => ReactNode> = {
    person: ({ id, indigent }) => (
      <Link
        {...(view === 'inbox'
          ? { to: '/admin/inbox/reports/$reportId', params: { reportId: id } }
          : {
              to: `/${areaOf(user)}/indigents/$indigentId`,
              params: { indigentId: indigent.id },
            })}
        className="font-semibold text-primary hover:underline"
      >
        {indigent.fullName}
      </Link>
    ),
    type: ({ id, type, description }) => (
      <div className="max-w-90 min-w-50 whitespace-normal">
        {view === 'person' && can(user, 'abuse.moderate') ? (
          <Link
            to="/admin/inbox/reports/$reportId"
            params={{ reportId: id }}
            className="font-semibold text-primary hover:underline"
          >
            {t(`abuse.type.${type}`)}
          </Link>
        ) : (
          t(`abuse.type.${type}`)
        )}
        <span
          // The queue shows one line of it; the report opens in full
          className={`text-xs break-words text-muted-foreground ${view === 'inbox' ? 'line-clamp-1 print:line-clamp-none' : 'block whitespace-pre-line'}`}
        >
          {description}
        </span>
      </div>
    ),
    incidentDate: ({ incidentDate }) => (incidentDate ? formatDay(incidentDate) : '—'),
    charity: ({ charity }) =>
      `${localName(charity)}${charity.id === user.charity?.id ? ` (${t('aid.yours')})` : ''}`,
    by: ({ submittedBy }) => submittedBy,
    createdAt: ({ createdAt }) => formatDate(createdAt),
    reviewedAt: ({ reviewedAt }) => reviewedAt && formatDate(reviewedAt),
    status: (report) => (
      <div className="flex max-w-60 flex-col items-start gap-1 whitespace-normal">
        <ReportStatusBadge status={report.status} />
        {report.reviewNote && (
          <span className="text-xs break-words text-muted-foreground">{report.reviewNote}</span>
        )}
      </div>
    ),
  }

  // A person's file has a report of its own to print
  const printable = view !== 'person'
  return (
    <>
      {printable && (
        <PrintHeading
          list={list}
          title={t(view === 'inbox' ? 'review.tabs.reports' : `abuse.tabs.${view}`)}
          filters={[
            [
              t('abuse.columns.status'),
              view !== 'city' && status !== 'all' && t(`abuse.status.${status}`),
            ],
            [t('abuse.columns.type'), filters.type && t(`abuse.type.${filters.type}`)],
          ]}
        />
      )}
      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b p-3 print:hidden shell:flex-row shell:items-center">
          {view === 'city' ? (
            <span className="me-auto" />
          ) : (
            <StatusFilter
              statuses={REPORT_STATUSES}
              counts={data.counts}
              label={(one) => t(`abuse.status.${one}`)}
              value={filters.status}
              onValueChange={(one) => setFilters({ status: one })}
            />
          )}
          <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
          <NativeSelect
            className="sm:w-60"
            aria-label={t('abuse.columns.type')}
            value={filters.type ?? ''}
            onChange={(e) => setFilters({ type: (e.target.value || null) as ReportType | null })}
          >
            <option value="">{t('abuse.anyType')}</option>
            {REPORT_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`abuse.type.${type}`)}
              </option>
            ))}
          </NativeSelect>
          {printable && <PrintButton list={list} />}
        </div>
        <Table className="print:text-xs">
          <TableHeader>
            <TableRow>
              {columns.map((key) => (
                <TableHead key={key}>{t(`abuse.columns.${key}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((report) => (
              <TableRow key={report.id}>
                {columns.map((key) => (
                  <TableCell key={key} className="align-top">
                    {cells[key](report)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {!data.items.length && (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="py-10 text-center whitespace-normal text-muted-foreground"
                >
                  {t(filtered ? 'abuse.noMatch' : `abuse.empty.${view}`)}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {(view === 'mine' || (view === 'person' && user.charity)) && (
          <p className="border-t px-6 py-3 text-xs text-muted-foreground">
            {t(`abuse.scope.${view}`)}
          </p>
        )}
        <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
      </Card>
    </>
  )
}
