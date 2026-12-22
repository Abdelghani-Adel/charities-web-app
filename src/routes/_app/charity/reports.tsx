import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CategoryFilter } from '@/aid/aid-parts'
import { useUser } from '@/auth/use-user'
import { ClearFilters } from '@/components/clear-filters'
import { DateFilter } from '@/components/date-filter'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatMonth, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { parseAsDay, parseAsIdOf, useFilters } from '@/lib/use-filters'
import { listsQuery } from '@/lists/api'
import { AidBars } from '@/reports/aid-bars'
import { charityReportQuery } from '@/reports/api'
import { ReportFooter, ReportScope, ReportTotals, useReportTitle } from '@/reports/report-parts'

export const Route = createFileRoute('/_app/charity/reports')({
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: CharityReportPage,
})

/** What the user's own charity gave, by category and month, to read or print (FR-G2). */
function CharityReportPage() {
  const { t } = useTranslation()
  const { charity } = useUser()
  const { data: lists } = useSuspenseQuery(listsQuery)
  const { filters, setFilters, filtered } = useFilters({
    from: parseAsDay,
    to: parseAsDay,
    category: parseAsIdOf(lists.aidCategories),
  })
  const { from, to } = filters
  const { data, error, isPlaceholderData, dataUpdatedAt } = useQuery(
    charityReportQuery({
      from: from ?? undefined,
      to: to ?? undefined,
      categoryId: filters.category ?? undefined,
    }),
  )
  const name = charity ? localName(charity) : ''
  useReportTitle(t('charityReport.title', { name }))

  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center print:hidden">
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
          onValueChange={(category) => setFilters({ category })}
        />
        <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        {/* Never the previous filters' figures on paper */}
        <Button className="sm:ms-auto" disabled={isPlaceholderData} onClick={() => window.print()}>
          <Printer />
          {t('report.print')}
        </Button>
      </div>
      <Card className="gap-6 px-6 print:gap-5 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {t('app.name')} · {t('charityReport.heading')}
          </p>
          <h2 className="text-xl font-bold">{name}</h2>
          <ReportScope
            from={from}
            to={to}
            category={lists.aidCategories.find((one) => one.id === filters.category)}
          />
        </header>
        <ReportTotals
          totals={[
            [t('report.totals.times'), formatNumber(data.times)],
            [t('charityReport.people'), formatNumber(data.people)],
            [t('report.totals.money'), t('common.egp', { amount: formatNumber(data.money) })],
            [t('charityReport.overridden'), formatNumber(data.overridden)],
          ]}
        />
        {data.times ? (
          <div className="grid gap-8 shell:grid-cols-2 print:grid-cols-2">
            <AidBars
              title={t('charityReport.byCategory')}
              rows={data.categories.map((one) => ({ ...one, key: one.id, label: localName(one) }))}
            />
            <AidBars
              title={t('charityReport.byMonth')}
              rows={data.months.map((one) => ({
                ...one,
                key: one.month,
                label: formatMonth(one.month),
              }))}
            />
          </div>
        ) : (
          <p className="text-muted-foreground">{t(filtered ? 'aid.noMatch' : 'aid.empty')}</p>
        )}
        <ReportFooter scope={t('charityReport.scope')} at={dataUpdatedAt} />
      </Card>
    </>
  )
}
