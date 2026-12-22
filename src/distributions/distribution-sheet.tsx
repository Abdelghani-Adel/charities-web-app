import { useQuery } from '@tanstack/react-query'
import { Lock, Printer } from 'lucide-react'
import { parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
import { ClearFilters } from '@/components/clear-filters'
import { PageHeader } from '@/components/page-header'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useFilters } from '@/lib/use-filters'
import { ReportFooter, useReportTitle } from '@/reports/report-parts'
import { PEOPLE_STATES, type PeopleState, sheetQuery } from './api'
import {
  DistributionDays,
  DistributionFacts,
  DistributionStatusBadge,
  receivedAt,
} from './distribution-parts'
import { DistributionTotals } from './distribution-page'

/**
 * The whole list on paper, with a place to sign: the backup for a day without
 * internet, and afterwards who received and who did not come.
 */
export function DistributionSheet({ id, name }: { id: string; name: string }) {
  const { t } = useTranslation()
  const { filters, setFilters, filtered } = useFilters({
    state: parseAsStringLiteral(PEOPLE_STATES),
  })
  const { data, error, isPlaceholderData, dataUpdatedAt } = useQuery(
    sheetQuery(id, filters.state ?? undefined),
  )
  useReportTitle(`${t('distributions.sheet.heading')} - ${name}`)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  const { distribution: item, people } = data
  const counts = {
    waiting: item.listed - item.received,
    received: item.received,
    recent: item.recent,
  }
  return (
    <>
      <div className="flex flex-col gap-4 print:hidden">
        <PageHeader
          title={t('distributions.sheet.heading')}
          back={{ to: '/charity/distributions/$distributionId', params: { distributionId: id } }}
        >
          {/* Never the previous filter's rows on paper */}
          <Button disabled={isPlaceholderData} onClick={() => window.print()}>
            <Printer />
            {t('report.print')}
          </Button>
        </PageHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <NativeSelect
            className="sm:w-60"
            aria-label={t('distributions.people.state')}
            value={filters.state ?? ''}
            onChange={(e) => setFilters({ state: (e.target.value || null) as PeopleState | null })}
          >
            <option value="">
              {t('distributions.people.any', { shown: formatNumber(item.listed) })}
            </option>
            {PEOPLE_STATES.map((one) => (
              <option key={one} value={one}>
                {t(`distributions.people.${one}`, { shown: formatNumber(counts[one]) })}
              </option>
            ))}
          </NativeSelect>
          <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        </div>
        {item.visibility === 'private' && (
          <Alert variant="warning">
            <Lock />
            <AlertDescription>{t('distributions.sheet.private')}</AlertDescription>
          </Alert>
        )}
      </div>
      <Card className="gap-6 px-6 print:gap-5 print:rounded-none print:border-0 print:p-0 print:shadow-none print:ring-0">
        <header className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {t('app.name')} · {t('distributions.sheet.heading')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold">{item.name}</h2>
            <DistributionStatusBadge status={item.status} />
          </div>
          <DistributionFacts item={item} />
          {filters.state && (
            <p>
              {t(`distributions.people.${filters.state}`, {
                shown: formatNumber(counts[filters.state]),
              })}
            </p>
          )}
        </header>
        <DistributionTotals item={item} />
        <DistributionDays item={item} />
        {people.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-0">{t('distributions.sheet.number')}</TableHead>
                <TableHead>{t('indigents.fields.fullName')}</TableHead>
                <TableHead>{t('indigents.fields.nationalId')}</TableHead>
                <TableHead>{t('indigents.fields.area')}</TableHead>
                <TableHead>{t('distributions.sheet.received')}</TableHead>
                <TableHead className="w-36">{t('distributions.sheet.signature')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {people.map(({ indigent, received, recent, reason }, index) => (
                <TableRow key={indigent.id} className="break-inside-avoid">
                  <TableCell>{formatNumber(index + 1)}</TableCell>
                  <TableCell className="font-semibold">
                    {indigent.fullName}
                    {!!recent.length && !reason && (
                      <span className="block text-xs font-normal text-warning">
                        {t('distributions.sheet.needsReason')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <bdi>{indigent.nationalId}</bdi>
                  </TableCell>
                  <TableCell>{indigent.district ? localName(indigent.district) : '—'}</TableCell>
                  <TableCell>
                    {received ? (
                      receivedAt(received)
                    ) : item.status === 'closed' ? (
                      t('distributions.sheet.absent')
                    ) : (
                      // To tick by hand
                      <span aria-hidden className="block size-4 rounded-sm border border-foreground" />
                    )}
                  </TableCell>
                  <TableCell />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-muted-foreground">
            {t(`distributions.people.${filtered ? 'noMatch' : 'empty'}`)}
          </p>
        )}
        <ReportFooter
          scope={item.status === 'open' ? t('distributions.sheet.scope') : ''}
          at={dataUpdatedAt}
        />
      </Card>
    </>
  )
}
