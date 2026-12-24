import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { ClearFilters } from '@/components/clear-filters'
import { Pager } from '@/components/pager'
import { PrintButton, PrintHeading, usePrintableList } from '@/components/printable-list'
import { StatusFilter } from '@/components/status-filter'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useFilters } from '@/lib/use-filters'
import { DISTRIBUTION_STATUSES, distributionsQuery, measured } from './api'
import { DistributionStatusBadge } from './distribution-parts'

const COLUMNS = ['name', 'date', 'category', 'value', 'received', 'status'] as const

/** The distribution days of the user's own charity, latest first. */
export function DistributionsList() {
  const { t } = useTranslation()
  const { filters, setFilters, page, paging, setPage, filtered } = useFilters({
    status: parseAsStringLiteral(DISTRIBUTION_STATUSES),
  })
  const list = usePrintableList(paging, (asked) =>
    distributionsQuery({ status: filters.status ?? undefined, ...asked }),
  )
  const { data, error } = list
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  return (
    <>
      <PrintHeading
        list={list}
        title={t('nav.charity.distributions')}
        filters={[
          [
            t('distributions.fields.status'),
            filters.status && t(`distributions.status.${filters.status}`),
          ],
        ]}
      />
      <p className="print:hidden text-muted-foreground">{t('distributions.intro')}</p>
      <Card className="flex flex-col gap-3 p-3 print:hidden shell:flex-row shell:items-center">
        <StatusFilter
          statuses={DISTRIBUTION_STATUSES}
          counts={data.counts}
          label={(one) => t(`distributions.status.${one}`)}
          value={filters.status ?? 'all'}
          onValueChange={(one) => setFilters({ status: one === 'all' ? null : one })}
        />
        <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        <PrintButton list={list} />
        <Can permission="distributions.manage">
          <Button asChild>
            <Link to="/charity/distributions/new">
              <Plus />
              {t('distributions.new.action')}
            </Link>
          </Button>
        </Can>
      </Card>
      <Card className="gap-0 py-0">
        <Table className="print:text-xs">
          <TableHeader>
            <TableRow>
              {COLUMNS.map((key) => (
                <TableHead key={key}>{t(`distributions.fields.${key}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="min-w-40 whitespace-normal">
                  <Link
                    to="/charity/distributions/$distributionId"
                    params={{ distributionId: item.id }}
                    className="font-semibold text-primary hover:underline"
                  >
                    {item.name}
                  </Link>
                  {item.place && (
                    <span className="block text-xs text-muted-foreground">{item.place}</span>
                  )}
                </TableCell>
                <TableCell>{formatDay(item.date)}</TableCell>
                <TableCell>{localName(item.category)}</TableCell>
                <TableCell>{measured(t, item.category, item.value)}</TableCell>
                <TableCell>
                  <bdi>
                    {formatNumber(item.received)} / {formatNumber(item.listed)}
                  </bdi>
                </TableCell>
                <TableCell>
                  <DistributionStatusBadge status={item.status} />
                </TableCell>
              </TableRow>
            ))}
            {!data.items.length && (
              <TableRow>
                <TableCell
                  colSpan={COLUMNS.length}
                  className="py-10 text-center whitespace-normal text-muted-foreground"
                >
                  {t(filtered ? 'distributions.noMatch' : 'distributions.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
      </Card>
    </>
  )
}
