import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { requireAny } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { localName } from '@/lib/local-name'
import { useTab } from '@/lib/use-filters'
import { listsQuery } from '@/lists/api'
import { PeopleTab, RecordsTab } from '@/reports/charity-tabs'
import { ReportPage } from '@/reports/report-page'
import { Summary } from '@/reports/summary'
import { REPORT_FILTERS, useReportFilters } from '@/reports/use-report-filters'

export const Route = createFileRoute('/_app/charity/reports')({
  beforeLoad: ({ context }) => requireAny(context.user, 'reports.view_own'),
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: CharityReportPage,
})

const TABS = ['summary', 'people', 'records'] as const

/** Who the user's own charity helped, and with what (FR-G2). */
function CharityReportPage() {
  const { t } = useTranslation()
  const { charity } = useUser()
  const { data: lists } = useSuspenseQuery(listsQuery)
  const [tab, setTab] = useTab(TABS, REPORT_FILTERS)
  const state = useReportFilters(lists.aidCategories, {})
  const { from, to, before } = state.days
  const filters = { from, to, categoryId: state.filters.category ?? undefined }
  return (
    <ReportPage
      side="charity"
      title={t('reports.title.charity', { name: charity ? localName(charity) : '' })}
      categories={lists.aidCategories}
      state={state}
      tabs={TABS}
      tab={tab}
      setTab={setTab}
    >
      {(key) =>
        key === 'summary' ? (
          <Summary side="charity" filters={filters} before={before} />
        ) : key === 'people' ? (
          <PeopleTab filters={filters} />
        ) : (
          <RecordsTab filters={filters} />
        )
      }
    </ReportPage>
  )
}
