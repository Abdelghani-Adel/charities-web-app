import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { requireAny } from '@/auth/access'
import { NativeSelect } from '@/components/ui/native-select'
import { localName } from '@/lib/local-name'
import { parseAsIdOf, useTab } from '@/lib/use-filters'
import { listsQuery } from '@/lists/api'
import { charityNamesQuery } from '@/reports/api'
import { AreasTab, CharitiesTab, DuplicatesTab } from '@/reports/platform-tabs'
import { ReportPage } from '@/reports/report-page'
import { Summary } from '@/reports/summary'
import { REPORT_FILTERS, useReportFilters } from '@/reports/use-report-filters'

export const Route = createFileRoute('/_app/admin/reports')({
  beforeLoad: ({ context }) => requireAny(context.user, 'reports.view_all'),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(listsQuery),
      queryClient.ensureQueryData(charityNamesQuery),
    ]),
  component: PlatformReportPage,
})

const TABS = ['summary', 'charities', 'areas', 'duplicates'] as const

/** Whether the aid of all charities reaches people fairly (FR-G3a). */
function PlatformReportPage() {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  const { data: charities } = useSuspenseQuery(charityNamesQuery)
  const [tab, setTab] = useTab(TABS, REPORT_FILTERS)
  const state = useReportFilters(lists.aidCategories, {
    charity: parseAsIdOf(charities),
    area: parseAsIdOf(lists.districts),
  })
  const { from, to, before } = state.days
  const { category, charity, area } = state.filters
  const filters = {
    from,
    to,
    categoryId: category ?? undefined,
    charityId: charity ?? undefined,
    districtId: area ?? undefined,
  }
  const others = [
    ['charity', charities, 'anyCharity'],
    ['area', lists.districts, 'anyArea'],
  ] as const
  return (
    <ReportPage
      side="platform"
      title={t('reports.title.platform')}
      categories={lists.aidCategories}
      state={state}
      moreFilters={others.map(([key, items, any]) => (
        <NativeSelect
          key={key}
          className="sm:w-44"
          aria-label={t(`reports.filters.${key}`)}
          value={state.filters[key] ?? ''}
          onChange={(e) => state.setFilters({ [key]: e.target.value || null })}
        >
          <option value="">{t(`reports.filters.${any}`)}</option>
          {items.map((one) => (
            <option key={one.id} value={one.id}>
              {localName(one)}
            </option>
          ))}
        </NativeSelect>
      ))}
      scope={others.map(([key, items, any]) => {
        const one = items.find((item) => item.id === state.filters[key])
        return [t(`reports.filters.${key}`), one ? localName(one) : t(`reports.filters.${any}`)]
      })}
      tabs={TABS}
      tab={tab}
      setTab={setTab}
    >
      {(key) =>
        key === 'summary' ? (
          <Summary side="platform" filters={filters} before={before} />
        ) : key === 'charities' ? (
          <CharitiesTab filters={filters} />
        ) : key === 'areas' ? (
          <AreasTab filters={filters} />
        ) : (
          <DuplicatesTab filters={filters} />
        )
      }
    </ReportPage>
  )
}
