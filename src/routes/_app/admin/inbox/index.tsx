import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { reportsQuery } from '@/abuse/api'
import { ReportsTable } from '@/abuse/reports-table'
import { can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RequestsTable } from '@/indigents/requests-table'
import { formatNumber } from '@/lib/format'
import { useTab } from '@/lib/use-filters'

export const Route = createFileRoute('/_app/admin/inbox/')({
  component: InboxPage,
})

const TABS = ['requests', 'reports'] as const

/** Requests and abuse reports to decide; who holds one of the two permissions sees that list alone. */
function InboxPage() {
  const user = useUser()
  if (!can(user, 'abuse.moderate')) return <Requests />
  if (!can(user, 'indigents.review')) return <ReportsTable view="inbox" />
  return <Both />
}

function Both() {
  const { t } = useTranslation()
  const [tab, setTab] = useTab(TABS)
  // Tells a reviewer on the first tab that reports are waiting on the other
  const { data } = useQuery(reportsQuery({ status: 'pending', page: 1 }))
  const waiting = data?.counts.pending
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList className="print:hidden" aria-label={t('review.tabs.label')}>
        {TABS.map((key) => (
          <TabsTrigger key={key} value={key}>
            {t(`review.tabs.${key}`)}
            {key === 'reports' && !!waiting && ` (${formatNumber(waiting)})`}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="requests">
        <Requests />
      </TabsContent>
      <TabsContent value="reports">
        <ReportsTable view="inbox" />
      </TabsContent>
    </Tabs>
  )
}

function Requests() {
  return (
    <RequestsTable
      side="admin"
      initial="pending"
      linkTo={({ id }) => ({ to: '/admin/inbox/$requestId', params: { requestId: id } })}
    />
  )
}
