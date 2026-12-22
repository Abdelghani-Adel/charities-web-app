import { useQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { cn } from 'cn'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { charityName } from '@/charities/name'
import { Pager } from '@/components/pager'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime, formatNumber } from '@/lib/format'
import { REQUEST_STATUSES, requestsQuery, type RequestRow, type RequestStatus } from './api'
import { RequestStatusBadge } from './badges'

/** Add requests by status: the reviewer's inbox, or a charity's own requests. */
export function RequestsTable({
  side,
  initial,
  linkTo,
}: {
  side: 'admin' | 'charity'
  /** Status shown first; every status when left out */
  initial?: RequestStatus
  linkTo: (request: RequestRow) => LinkProps
}) {
  const { t } = useTranslation()
  const [filters, setFilters] = useState({ status: initial, page: 1 })
  // The route loads the first page; another filter keeps the old rows until the new ones arrive
  const { data, error } = useQuery(requestsQuery(filters))
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  const all = Object.values(data.counts).reduce((a, b) => a + b, 0)
  const tabs = [undefined, ...REQUEST_STATUSES]
  const columns = ['person', 'nationalId', side === 'admin' ? 'charity' : 'by', 'date', 'status']

  return (
    <Card className="gap-0 py-0">
      <div role="group" aria-label={t('requests.filter')} className="flex flex-wrap gap-1 border-b p-3">
        {tabs.map((status) => (
          <button
            key={status ?? 'all'}
            type="button"
            aria-pressed={filters.status === status}
            className={cn(
              'rounded-lg px-3 py-1.5 font-medium text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
              'aria-pressed:bg-primary-soft aria-pressed:text-primary',
            )}
            onClick={() => setFilters({ status, page: 1 })}
          >
            {t(status ? `requests.status.${status}` : 'requests.all')} (
            {formatNumber(status ? data.counts[status] : all)})
          </button>
        ))}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((key) => (
              <TableHead key={key}>{t(`requests.columns.${key}`)}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.items.map((request) => (
            <TableRow key={request.id}>
              <TableCell>
                <Link
                  {...linkTo(request)}
                  className="font-semibold text-primary hover:underline"
                >
                  {request.fullName}
                </Link>
                {side === 'charity' && request.reviewNote && request.status !== 'pending' && (
                  <span className="block max-w-80 truncate text-xs text-muted-foreground">
                    {request.reviewNote}
                  </span>
                )}
              </TableCell>
              <TableCell>
                <bdi>{request.nationalId}</bdi>
              </TableCell>
              <TableCell>
                {side === 'charity'
                  ? request.submittedBy
                  : request.charity && charityName(request.charity)}
              </TableCell>
              <TableCell>{formatDateTime(request.submittedAt)}</TableCell>
              <TableCell>
                <RequestStatusBadge status={request.status} />
              </TableCell>
            </TableRow>
          ))}
          {!data.items.length && (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="py-10 text-center whitespace-normal text-muted-foreground"
              >
                {t(filters.status === 'pending' ? 'requests.nonePending' : 'requests.none')}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <Pager
        page={filters.page}
        pageSize={data.pageSize}
        total={data.total}
        onPage={(page) => setFilters({ ...filters, page })}
      />
    </Card>
  )
}
