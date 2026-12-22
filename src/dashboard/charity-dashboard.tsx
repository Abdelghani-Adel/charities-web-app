import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { FileText, Gift, Heart, Search, SquarePen, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { VisibilityBadge } from '@/aid/aid-parts'
import { RecordAidButton } from '@/aid/record-aid-button'
import { today } from '@/aid/schemas'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { RequestStatusBadge } from '@/indigents/badges'
import { formatDate, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { charityDashboardQuery } from '@/reports/api'
import { Greeting, Panel, PanelRow, Stats } from './dashboard-parts'

export function CharityDashboard() {
  return (
    <>
      <Greeting />
      {/* Does not wait for the figures: this is what the page is opened for most */}
      <FindPerson />
      <Figures />
    </>
  )
}

function Figures() {
  const { t } = useTranslation()
  const { data, error } = useQuery(charityDashboardQuery)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  const { latestAid, requests } = data

  return (
    <>
      <Stats
        stats={[
          { label: t('dashboard.served'), value: data.people, icon: Users },
          {
            label: t('dashboard.aidThisMonth'),
            value: data.aidThisMonth,
            icon: Gift,
            link: {
              to: '/charity/aid',
              search: { month: today().slice(0, 7), status: 'active' } as never,
            },
          },
          {
            label: t('dashboard.pending'),
            value: requests.pending,
            icon: FileText,
            tone: 'info',
            link: { to: '/charity/requests', search: { status: 'pending' } as never },
          },
          {
            label: t('dashboard.toComplete'),
            value: requests.toComplete,
            icon: SquarePen,
            tone: 'warning',
            link: { to: '/charity/requests', search: { status: 'changes_requested' } as never },
          },
          {
            label: t('dashboard.openCases'),
            value: data.openCases,
            icon: Heart,
            link: { to: '/charity/fundraising' },
          },
        ]}
      />
      <div className="grid items-start gap-4 shell:grid-cols-2 shell:gap-6">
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
        <Panel
          title={t('dashboard.answers')}
          empty={t('dashboard.noAnswers')}
          action={
            <Button variant="outline" size="sm" asChild>
              <Link to="/charity/requests">{t('dashboard.all')}</Link>
            </Button>
          }
        >
          {requests.answered.map((request) => (
            <PanelRow key={request.id}>
              <div className="min-w-0">
                <Link
                  to="/charity/requests/$requestId"
                  params={{ requestId: request.id }}
                  className="font-semibold text-primary hover:underline"
                >
                  {request.fullName}
                </Link>
                <span className="block text-xs text-muted-foreground">
                  {t(`requests.type.${request.type}`)}
                  {request.reviewedAt && ` · ${formatDate(request.reviewedAt)}`}
                </span>
                {request.reviewNote && (
                  <span className="block text-xs break-words">{request.reviewNote}</span>
                )}
              </div>
              <RequestStatusBadge status={request.status} />
            </PanelRow>
          ))}
        </Panel>
      </div>
    </>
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
          <h3 className="text-base font-semibold">{t('dashboard.find')}</h3>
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
