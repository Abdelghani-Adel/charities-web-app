import { useQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { cn } from 'cn'
import { parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
import { ClearFilters } from '@/components/clear-filters'
import { Pager } from '@/components/pager'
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
import { formatDateTime, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useFilters } from '@/lib/use-filters'
import {
  REQUEST_STATUSES,
  REQUEST_TYPES,
  requestsQuery,
  type RequestRow,
  type RequestStatus,
  type RequestType,
} from './api'
import { RequestStatusBadge, RequestTypeBadge } from './badges'
import { factOf } from './edit-fields'

const STATUSES = ['all', ...REQUEST_STATUSES] as const

/** Add and edit requests by status: the reviewer's inbox, or a charity's own requests. */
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
  const { filters, setFilters, page, setPage } = useFilters({
    status: parseAsStringLiteral(STATUSES).withDefault(initial ?? 'all'),
    type: parseAsStringLiteral(REQUEST_TYPES),
  })
  const shown = filters.status
  const { data, error } = useQuery(
    requestsQuery({
      status: shown === 'all' ? undefined : shown,
      type: filters.type ?? undefined,
      page,
    }),
  )
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  const all = Object.values(data.counts).reduce((a, b) => a + b, 0)
  const columns = [
    'type',
    'person',
    'nationalId',
    side === 'admin' ? 'charity' : 'by',
    'date',
    'status',
  ]

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-3 border-b p-3 shell:flex-row shell:items-center">
        <div role="group" aria-label={t('requests.filter')} className="me-auto flex flex-wrap gap-1">
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={shown === status}
              className={cn(
                'rounded-lg px-3 py-1.5 font-medium text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
                'aria-pressed:bg-primary-soft aria-pressed:text-primary',
              )}
              onClick={() => setFilters({ status })}
            >
              {t(status === 'all' ? 'requests.all' : `requests.status.${status}`)} (
              {formatNumber(status === 'all' ? all : data.counts[status])})
            </button>
          ))}
        </div>
        <ClearFilters
          shown={filters.type !== null || shown !== (initial ?? 'all')}
          onClear={() => setFilters(null)}
        />
        <NativeSelect
          className="sm:w-44"
          aria-label={t('requests.columns.type')}
          value={filters.type ?? ''}
          onChange={(e) => setFilters({ type: (e.target.value || null) as RequestType | null })}
        >
          <option value="">{t('requests.anyType')}</option>
          {REQUEST_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`requests.type.${type}`)}
            </option>
          ))}
        </NativeSelect>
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
                <RequestTypeBadge type={request.type} />
              </TableCell>
              <TableCell>
                <Link
                  {...linkTo(request)}
                  className="font-semibold text-primary hover:underline"
                >
                  {request.fullName}
                </Link>
                {!!request.fields.length && (
                  <span className="block max-w-80 truncate text-xs text-muted-foreground">
                    {request.fields
                      .map((field) => t(`indigents.fields.${factOf(field)}`))
                      .join(t('common.comma'))}
                  </span>
                )}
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
                  : request.charity && localName(request.charity)}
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
                {t(shown === 'pending' ? 'requests.nonePending' : 'requests.none')}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <Pager
        page={page}
        pageSize={data.pageSize}
        total={data.total}
        onPage={setPage}
      />
    </Card>
  )
}
