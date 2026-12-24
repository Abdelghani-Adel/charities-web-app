import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CategoryFilter } from '@/aid/aid-parts'
import { today } from '@/aid/schemas'
import { ClearFilters } from '@/components/clear-filters'
import { DateFilter } from '@/components/date-filter'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { NativeSelect } from '@/components/ui/native-select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import type { AidCategory } from '@/lists/api'
import type { Side } from './api'
import { type Days, PERIODS, type Period } from './period'
import { PrintProvider } from './print'
import { ReportFooter, useReportTitle } from './report-parts'

type Tab = 'summary' | 'people' | 'records' | 'charities' | 'areas' | 'duplicates'

/**
 * A report in tabs that share their filters. Paper gets the open tab, with a
 * heading that says in words what it was filtered by.
 */
export function ReportPage<T extends Tab>({
  side,
  title,
  categories,
  state,
  moreFilters,
  scope = [],
  tabs,
  tab,
  setTab,
  children,
}: {
  side: Side
  title: string
  categories: AidCategory[]
  state: {
    period: Period
    days: Days & { before?: Required<Days> }
    filters: { category: string | null }
    setFilters: (
      changes: {
        period?: Period | null
        from?: string | null
        to?: string | null
        category?: string | null
      } | null,
    ) => void
    filtered: boolean
  }
  moreFilters?: ReactNode
  /** The other filters in words, for paper */
  scope?: (readonly [label: string, value: string])[]
  tabs: readonly T[]
  tab: T
  setTab: (tab: string) => void
  children: (tab: T) => ReactNode
}) {
  const { t } = useTranslation()
  const tabName = (key: Tab) => t(`reports.tabs.${key}`)
  const { period, days, filters, setFilters } = state
  const { from, to, before } = days
  const heading = `${title} · ${tabName(tab)}`
  useReportTitle(heading)

  const inWords =
    from && to
      ? t('reports.period.range', { from: formatDay(from), to: formatDay(to) })
      : from
        ? t('reports.period.from', { from: formatDay(from) })
        : to
          ? t('reports.period.to', { to: formatDay(to) })
          : t('reports.period.all')
  const compared =
    tab === 'summary' &&
    before &&
    ` · ${t('reports.period.compared', { from: formatDay(before.from), to: formatDay(before.to) })}`
  const category = categories.find((one) => one.id === filters.category)

  return (
    <PrintProvider>
      {(printButton) => (
        <>
          <div className="flex flex-col gap-3 print:hidden">
            <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
              <NativeSelect
                className="sm:w-44"
                aria-label={t('reports.period.label')}
                value={period}
                onChange={(e) => {
                  const next = e.target.value as Period
                  setFilters({
                    period: next === PERIODS[0] ? null : next,
                    // Chosen dates start from the ones on screen
                    from: next === 'custom' ? (from ?? null) : null,
                    to: next === 'custom' ? (to ?? today()) : null,
                  })
                }}
              >
                {PERIODS.map((key) => (
                  <option key={key} value={key}>
                    {t(`reports.period.${key}`)}
                  </option>
                ))}
              </NativeSelect>
              {period === 'custom' && (
                <>
                  <DateFilter
                    label={t('common.from')}
                    value={from ?? null}
                    onValueChange={(day) => setFilters({ period: 'custom', from: day })}
                  />
                  <DateFilter
                    label={t('common.to')}
                    value={to ?? null}
                    onValueChange={(day) => setFilters({ period: 'custom', to: day })}
                  />
                </>
              )}
              <CategoryFilter
                categories={categories}
                value={filters.category}
                onValueChange={(one) => setFilters({ category: one })}
              />
              {moreFilters}
              <ClearFilters shown={state.filtered} onClear={() => setFilters(null)} />
              {printButton}
            </div>
            {from && to && from > to && (
              <Alert variant="warning">
                <TriangleAlert />
                <AlertDescription>{t('reports.period.reversed')}</AlertDescription>
              </Alert>
            )}
            <p className="text-muted-foreground" aria-live="polite">
              {inWords}
              {compared}
            </p>
          </div>
          <header className="hidden flex-col gap-1 border-b-2 border-primary pb-3 print:mb-4 print:flex">
            <p className="text-xs text-muted-foreground">{t('app.name')}</p>
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="font-semibold">{tabName(tab)}</p>
            <p className="text-xs">
              {inWords}
              {compared}
            </p>
            <p className="text-xs">
              {[
                [
                  t('reports.filters.category'),
                  category ? localName(category) : t('aid.anyCategory'),
                ],
                ...scope,
              ]
                .map(([label, value]) => `${label}: ${value}`)
                .join(' · ')}
            </p>
          </header>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList aria-label={t('reports.tabs.label')} className="print:hidden">
              {tabs.map((key) => (
                <TabsTrigger key={key} value={key}>
                  {tabName(key)}
                </TabsTrigger>
              ))}
            </TabsList>
            {tabs.map((key) => (
              <TabsContent key={key} value={key}>
                {children(key)}
              </TabsContent>
            ))}
          </Tabs>
          <ReportFooter scope={t(`reports.scope.${side}`)} at={Date.now()} />
        </>
      )}
    </PrintProvider>
  )
}
