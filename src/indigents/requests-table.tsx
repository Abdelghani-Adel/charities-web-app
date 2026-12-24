import { Link, type LinkProps } from '@tanstack/react-router'
import { parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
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
import { formatDateTime } from '@/lib/format'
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
import { fieldKey } from './edit-fields'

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
  const { filters, setFilters, page, paging, setPage } = useFilters({
    status: parseAsStringLiteral(STATUSES).withDefault(initial ?? 'all'),
    type: parseAsStringLiteral(REQUEST_TYPES),
  })
  const shown = filters.status
  const list = usePrintableList(paging, (asked) =>
    requestsQuery({
      status: shown === 'all' ? undefined : shown,
      type: filters.type ?? undefined,
      ...asked,
    }),
  )
  const { data, error } = list
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  const columns = [
    'type',
    'person',
    'nationalId',
    side === 'admin' ? 'charity' : 'by',
    'date',
    'status',
  ]

  return (
    <>
      <PrintHeading
        list={list}
        title={t(side === 'admin' ? 'review.tabs.requests' : 'nav.charity.requests')}
        filters={[
          [t('requests.columns.status'), shown !== 'all' && t(`requests.status.${shown}`)],
          [t('requests.columns.type'), filters.type && t(`requests.type.${filters.type}`)],
        ]}
      />
      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b p-3 print:hidden shell:flex-row shell:items-center">
          <StatusFilter
            statuses={REQUEST_STATUSES}
            counts={data.counts}
            label={(status) => t(`requests.status.${status}`)}
            value={shown}
            onValueChange={(status) => setFilters({ status })}
          />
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
          <PrintButton list={list} />
        </div>
        <Table className="print:text-xs">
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
                    <span className="block max-w-80 truncate text-xs text-muted-foreground print:whitespace-normal">
                      {request.fields
                        .map((field) => t(fieldKey(request.type, field)))
                        .join(t('common.comma'))}
                    </span>
                  )}
                  {side === 'charity' && request.reviewNote && request.status !== 'pending' && (
                    <span className="block max-w-80 truncate text-xs text-muted-foreground print:whitespace-normal">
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
                  {side === 'charity' && (
                    <>
                      {' '}
                      <Link
                        to="/charity/indigents"
                        className="font-medium text-primary hover:underline"
                      >
                        {t('fundraising.findPerson')}
                      </Link>
                    </>
                  )}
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
    </>
  )
}
