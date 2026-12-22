import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CategoryFilter } from '@/aid/aid-parts'
import { requireAny } from '@/auth/access'
import { ClearFilters } from '@/components/clear-filters'
import { DateFilter } from '@/components/date-filter'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import { formatMonth, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { parseAsDay, parseAsIdOf, useFilters } from '@/lib/use-filters'
import { listsQuery } from '@/lists/api'
import { AidBars } from '@/reports/aid-bars'
import { charityNamesQuery, platformReportQuery } from '@/reports/api'
import { ReportFooter, ReportScope, ReportTotals, useReportTitle } from '@/reports/report-parts'

export const Route = createFileRoute('/_app/admin/reports')({
  beforeLoad: ({ context }) => requireAny(context.user, 'reports.view_all'),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(listsQuery),
      queryClient.ensureQueryData(charityNamesQuery),
    ]),
  component: PlatformReportPage,
})

/** What all charities gave, by charity, area, category and month, to read or print. */
function PlatformReportPage() {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  const { data: charities } = useSuspenseQuery(charityNamesQuery)
  const { filters, setFilters, filtered } = useFilters({
    from: parseAsDay,
    to: parseAsDay,
    category: parseAsIdOf(lists.aidCategories),
    charity: parseAsIdOf(charities),
    area: parseAsIdOf(lists.districts),
  })
  const { from, to } = filters
  const { data, error, isPlaceholderData, dataUpdatedAt } = useQuery(
    platformReportQuery({
      from: from ?? undefined,
      to: to ?? undefined,
      categoryId: filters.category ?? undefined,
      charityId: filters.charity ?? undefined,
      districtId: filters.area ?? undefined,
    }),
  )
  const charity = charities.find((one) => one.id === filters.charity)
  const area = lists.districts.find((one) => one.id === filters.area)
  useReportTitle(t('platformReport.title'))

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
        <NativeSelect
          className="sm:w-44"
          aria-label={t('platformReport.charity')}
          value={filters.charity ?? ''}
          onChange={(e) => setFilters({ charity: e.target.value || null })}
        >
          <option value="">{t('platformReport.anyCharity')}</option>
          {charities.map((one) => (
            <option key={one.id} value={one.id}>
              {localName(one)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          className="sm:w-44"
          aria-label={t('platformReport.area')}
          value={filters.area ?? ''}
          onChange={(e) => setFilters({ area: e.target.value || null })}
        >
          <option value="">{t('platformReport.anyArea')}</option>
          {lists.districts.map((one) => (
            <option key={one.id} value={one.id}>
              {localName(one)}
            </option>
          ))}
        </NativeSelect>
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
            {t('app.name')} · {t('app.city')}
          </p>
          <h2 className="text-xl font-bold">{t('platformReport.title')}</h2>
          <ReportScope
            from={from}
            to={to}
            category={lists.aidCategories.find((one) => one.id === filters.category)}
            more={[
              [t('platformReport.charity'), charity ? localName(charity) : t('platformReport.anyCharity')],
              [t('platformReport.area'), area ? localName(area) : t('platformReport.anyArea')],
            ]}
          />
        </header>
        <ReportTotals
          totals={[
            [t('report.totals.times'), formatNumber(data.times)],
            [t('charityReport.people'), formatNumber(data.people)],
            [t('report.totals.money'), t('common.egp', { amount: formatNumber(data.money) })],
            [
              t('charityReport.overridden'),
              data.times
                ? t('platformReport.share', {
                    shown: formatNumber(data.overridden),
                    percent: formatNumber(Math.round((data.overridden / data.times) * 1000) / 10),
                  })
                : formatNumber(0),
            ],
          ]}
        />
        {data.times ? (
          <div className="grid gap-8 shell:grid-cols-2 print:grid-cols-2">
            <AidBars
              title={t('platformReport.byCharity')}
              rows={data.charities.map((one) => ({ ...one, key: one.id, label: localName(one) }))}
            />
            <AidBars
              title={t('platformReport.byArea')}
              rows={data.areas.map((one) => ({
                ...one,
                key: one.id ?? '',
                label: one.id ? localName(one) : t('platformReport.noArea'),
              }))}
            />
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
        <ReportFooter scope={t('report.scope.all')} at={dataUpdatedAt} />
      </Card>
    </>
  )
}
