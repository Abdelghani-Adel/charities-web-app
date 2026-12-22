import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import type { LinkProps } from '@tanstack/react-router'
import { Lock, Printer } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AidNotes, AidValue, CategoryFilter, VisibilityBadge } from '@/aid/aid-parts'
import { can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { ClearFilters } from '@/components/clear-filters'
import { DateFilter } from '@/components/date-filter'
import { PageHeader } from '@/components/page-header'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { CaseStatusBadge } from '@/fundraising/case-parts'
import { formatDate, formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { parseAsDay, parseAsIdOf, useFilters } from '@/lib/use-filters'
import { listsQuery } from '@/lists/api'
import { ReportFooter, ReportScope, ReportTotals, useReportTitle } from '@/reports/report-parts'
import { indigentQuery, indigentReportQuery } from './api'
import { FlagBadge, IndigentStatusBadge } from './badges'
import { IndigentFacts } from './indigent-facts'

const FACTS = [
  'nationalId',
  'birthDate',
  'phones',
  'maritalStatus',
  'types',
  'area',
  'address',
  'dependentsCount',
] as const

/**
 * What a person received and the confirmed reports about them, on one page to
 * print or save as PDF (FR-G1). The app around it is left out on paper.
 */
export function IndigentReport({ id, back }: { id: string; back: LinkProps }) {
  const { t } = useTranslation()
  const user = useUser()
  const { data: person } = useSuspenseQuery(indigentQuery(id))
  const { data: lists } = useSuspenseQuery(listsQuery)
  const { filters, setFilters, filtered } = useFilters({
    from: parseAsDay,
    to: parseAsDay,
    category: parseAsIdOf(lists.aidCategories),
  })
  const { from, to } = filters
  const { data, error, isPlaceholderData, dataUpdatedAt } = useQuery(
    indigentReportQuery(id, {
      from: from ?? undefined,
      to: to ?? undefined,
      categoryId: filters.category ?? undefined,
    }),
  )

  useReportTitle(t('report.title', { name: person.fullName }))

  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  const { aid, reports, cases } = data
  const category = lists.aidCategories.find((one) => one.id === filters.category)
  const money = aid.reduce((sum, one) => sum + (one.amount ?? 0), 0)
  const totals = [
    ['times', formatNumber(aid.length)],
    ['money', t('common.egp', { amount: formatNumber(money) })],
    ['charities', formatNumber(new Set(aid.map((one) => one.charity.id)).size)],
    ['reports', formatNumber(reports.length)],
  ] as const
  const scope = user.charity ? 'charity' : can(user, 'reports.view_all') ? 'all' : 'public'

  return (
    <>
      <div className="flex flex-col gap-4 print:hidden">
        <PageHeader title={t('report.heading')} back={back}>
          {/* Never the previous filters' rows on paper */}
          <Button disabled={isPlaceholderData} onClick={() => window.print()}>
            <Printer />
            {t('report.print')}
          </Button>
        </PageHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <DateFilter
            label={t('common.from')}
            value={from}
            onValueChange={(day) => setFilters({ from: day })}
          />
          <DateFilter
            label={t('common.to')}
            value={to}
            onValueChange={(day) => setFilters({ to: day })}
          />
          <CategoryFilter
            categories={lists.aidCategories}
            value={filters.category}
            onValueChange={(one) => setFilters({ category: one })}
          />
          <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        </div>
        {aid.some((one) => one.visibility === 'private') && (
          <Alert variant="warning">
            <Lock />
            <AlertDescription>{t('report.private')}</AlertDescription>
          </Alert>
        )}
      </div>
      <Card className="gap-6 px-6 print:gap-5 print:rounded-none print:border-0 print:p-0 print:shadow-none print:ring-0">
        <header className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {t('app.name')} · {t('report.heading')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold">{person.fullName}</h2>
            <IndigentStatusBadge status={person.status} />
            {person.isFlagged && <FlagBadge />}
          </div>
          <ReportScope from={from} to={to} category={category} />
        </header>
        <IndigentFacts data={person} only={FACTS} />
        <ReportTotals totals={totals.map(([key, value]) => [t(`report.totals.${key}`), value])} />
        <Section
          title={t('aid.history.title')}
          columns={(['date', 'category', 'value', 'charity', 'visibility', 'notes'] as const).map(
            (key) => t(`aid.fields.${key}`),
          )}
          empty={t(filtered ? 'aid.noMatch' : 'aid.history.empty')}
        >
          {aid.map((one) => (
            <TableRow key={one.id}>
              <TableCell>{formatDay(one.aidDate)}</TableCell>
              <TableCell>{localName(one.category)}</TableCell>
              <TableCell>
                <AidValue aid={one} />
              </TableCell>
              <TableCell>{localName(one.charity)}</TableCell>
              <TableCell>
                <VisibilityBadge visibility={one.visibility} />
              </TableCell>
              <TableCell>
                <AidNotes aid={one} />
              </TableCell>
            </TableRow>
          ))}
        </Section>
        <Section
          title={t('nav.charity.fundraising')}
          columns={(
            ['title', 'charity', 'targetAmount', 'raised', 'status', 'createdAt'] as const
          ).map((key) => t(`fundraising.fields.${key}`))}
          empty={t(from || to ? 'fundraising.noMatch' : 'fundraising.emptyPerson')}
        >
          {cases.map((one) => (
            <TableRow key={one.id}>
              <TableCell className="min-w-40 whitespace-normal">
                {one.title}
                <span className="block text-xs text-muted-foreground">
                  {t(`fundraising.type.${one.caseType}`)}
                </span>
              </TableCell>
              <TableCell>{localName(one.charity)}</TableCell>
              <TableCell>{formatNumber(one.targetAmount)}</TableCell>
              <TableCell>{formatNumber(one.raised)}</TableCell>
              <TableCell>
                <CaseStatusBadge status={one.status} />
              </TableCell>
              <TableCell>{formatDate(one.createdAt)}</TableCell>
            </TableRow>
          ))}
        </Section>
        <Section
          title={t('report.reports')}
          columns={(['type', 'incidentDate', 'charity', 'reviewedAt'] as const).map((key) =>
            t(`abuse.columns.${key}`),
          )}
          empty={t(from || to ? 'abuse.noMatch' : 'abuse.empty.city')}
        >
          {reports.map((one) => (
            <TableRow key={one.id}>
              <TableCell className="min-w-50 whitespace-normal">
                {t(`abuse.type.${one.type}`)}
                <span className="block text-xs break-words whitespace-pre-line text-muted-foreground">
                  {one.description}
                </span>
              </TableCell>
              <TableCell>{one.incidentDate ? formatDay(one.incidentDate) : '—'}</TableCell>
              <TableCell>{localName(one.charity)}</TableCell>
              <TableCell>{one.reviewedAt && formatDate(one.reviewedAt)}</TableCell>
            </TableRow>
          ))}
        </Section>
        <ReportFooter scope={t(`report.scope.${scope}`)} at={dataUpdatedAt} />
      </Card>
    </>
  )
}

function Section({
  title,
  columns,
  empty,
  children,
}: {
  title: string
  columns: string[]
  empty: string
  children: ReactNode[]
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-base font-semibold">{title}</h3>
      {children.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column}>{column}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>{children}</TableBody>
        </Table>
      ) : (
        <p className="text-muted-foreground">{empty}</p>
      )}
    </section>
  )
}
