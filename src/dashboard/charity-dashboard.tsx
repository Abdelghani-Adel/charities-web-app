import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { FileText, Gift, Heart, Search, SquarePen, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { VisibilityBadge } from '@/aid/aid-parts'
import { RecordAidButton } from '@/aid/record-aid-button'
import { today } from '@/aid/schemas'
import { Can } from '@/auth/can'
import { ErrorPage } from '@/components/status-page'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatDate, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { notificationsQuery } from '@/notifications/api'
import { NotificationLink } from '@/notifications/notification-link'
import { charityDashboardQuery } from '@/reports/api'
import { FiguresSkeleton, Greeting, Panel, PanelRow, Stats } from './dashboard-parts'

/** As many as the latest aid beside them */
const LATEST = 5

export function CharityDashboard() {
  return (
    <>
      <Greeting />
      {/* Does not wait for the figures: this is what the page is opened for most */}
      <Can permission="indigents.search">
        <FindPerson />
      </Can>
      <Figures />
    </>
  )
}

function Figures() {
  const { t } = useTranslation()
  const { data, error } = useQuery(charityDashboardQuery)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <FiguresSkeleton stats={5} />
  const { people, aidThisMonth, latestAid, requests, openCases } = data
  // Without what the user's permissions leave out
  const stats = [
    people !== null && { label: t('dashboard.served'), value: people, icon: Users },
    aidThisMonth !== null && {
      label: t('dashboard.aidThisMonth'),
      value: aidThisMonth,
      icon: Gift,
      link: {
        to: '/charity/aid' as const,
        search: { month: today().slice(0, 7), status: 'active' } as never,
      },
    },
    requests && {
      label: t('dashboard.pending'),
      value: requests.pending,
      icon: FileText,
      tone: 'info' as const,
      link: { to: '/charity/requests' as const, search: { status: 'pending' } as never },
    },
    requests && {
      label: t('dashboard.toComplete'),
      value: requests.toComplete,
      icon: SquarePen,
      tone: 'warning' as const,
      link: { to: '/charity/requests' as const, search: { status: 'changes_requested' } as never },
    },
    openCases !== null && {
      label: t('dashboard.openCases'),
      value: openCases,
      icon: Heart,
      link: { to: '/charity/fundraising' as const },
    },
  ].filter((stat) => !!stat)

  return (
    <>
      {stats.length > 0 && <Stats stats={stats} />}
      <div className="grid items-start gap-4 shell:grid-cols-2 shell:gap-6">
        {latestAid && (
          <Panel
            title={t('dashboard.latestAid')}
            empty={t('aid.empty')}
            action={
              <Button variant="outline" size="sm" asChild>
                <Link to="/charity/aid">{t('dashboard.all')}</Link>
              </Button>
            }
          >
            {latestAid.map((aid) => (
              <PanelRow key={aid.id}>
                <div className="min-w-0">
                  <Link
                    to="/charity/indigents/$indigentId"
                    params={{ indigentId: aid.indigent.id }}
                    className="font-semibold text-primary hover:underline"
                  >
                    {aid.indigent.fullName}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {[
                      localName(aid.category),
                      aid.amount !== null && t('common.egp', { amount: formatNumber(aid.amount) }),
                      formatDate(aid.createdAt),
                      aid.recordedBy,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <VisibilityBadge visibility={aid.visibility} />
              </PanelRow>
            ))}
          </Panel>
        )}
        <LatestNews />
      </div>
    </>
  )
}

function LatestNews() {
  const { t } = useTranslation()
  const { data, error } = useQuery(notificationsQuery({ page: 1 }))
  return (
    <Panel
      title={t('notifications.latest')}
      empty={t(error ? 'notifications.failed' : data ? 'notifications.empty' : 'common.loading')}
      action={
        <Button variant="outline" size="sm" asChild>
          <Link to="/charity/notifications">{t('dashboard.all')}</Link>
        </Button>
      }
    >
      {data?.items.slice(0, LATEST).map((item) => (
        <PanelRow key={item.id}>
          <NotificationLink item={item} className="flex-1 hover:underline" />
        </PanelRow>
      ))}
    </Panel>
  )
}

/** Looks someone up before giving them anything; the list of beneficiaries shows the result. */
function FindPerson() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{t('dashboard.find')}</h2>
          <RecordAidButton />
        </div>
        <form
          role="search"
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            const search = String(new FormData(event.currentTarget).get('q')).trim()
            // In the history state, so that names and IDs never show in the address
            if (search) void navigate({ to: '/charity/indigents', state: { search } })
          }}
        >
          <Input
            name="q"
            type="search"
            aria-label={t('indigents.search')}
            placeholder={t('indigents.search')}
          />
          <Button type="submit" variant="outline">
            <Search />
            {t('dashboard.search')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
