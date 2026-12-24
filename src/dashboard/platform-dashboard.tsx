import { useQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { Building2, Gift, Inbox, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { today } from '@/aid/schemas'
import { auditQuery } from '@/audit/api'
import { AuditTable } from '@/audit/audit-table'
import { can } from '@/auth/access'
import { Can } from '@/auth/can'
import { useUser } from '@/auth/use-user'
import { ErrorPage } from '@/components/status-page'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RequestTypeBadge } from '@/indigents/badges'
import { formatDate, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { platformDashboardQuery } from '@/reports/api'
import { FiguresSkeleton, Greeting, Panel, PanelRow, type Stat, Stats } from './dashboard-parts'

const daysAgo = (days: number) => today(new Date(Date.now() - days * 86_400_000))

/** Counts for every admin, and the work each one may do (FR-G3). */
export function PlatformDashboard() {
  return (
    <>
      <Greeting />
      <Figures />
      <Can permission="audit.view">
        <LatestChanges />
      </Can>
    </>
  )
}

function Figures() {
  const { t } = useTranslation()
  const user = useUser()
  const { data, error } = useQuery(platformDashboardQuery)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <FiguresSkeleton stats={4} />

  const { requests, reports } = data
  const seesAll = can(user, 'reports.view_all')
  const reviews = !!(requests || reports)
  const waiting = [
    ...(requests ?? []).map(({ type, ...rest }) => ({
      key: type,
      badge: <RequestTypeBadge type={type} />,
      link: { to: '/admin/inbox', search: { type } as never } satisfies LinkProps,
      ...rest,
    })),
    ...(reports?.count
      ? [
          {
            key: 'reports',
            badge: <Badge variant="destructive">{t('dashboard.report')}</Badge>,
            link: { to: '/admin/inbox', search: { tab: 'reports' } as never } satisfies LinkProps,
            ...reports,
          },
        ]
      : []),
  ]
  // The figures are of the last 30 days
  const repeats = (search: object = {}): LinkProps | undefined =>
    seesAll
      ? {
          to: '/admin/reports',
          search: { tab: 'duplicates', from: daysAgo(30), to: today(), ...search } as never,
        }
      : undefined
  const stats: Stat[] = [
    {
      label: t('dashboard.charities'),
      value: data.charities,
      icon: Building2,
      link: can(user, 'charities.manage') ? { to: '/admin/charities' } : undefined,
    },
    {
      label: t('dashboard.registered'),
      value: data.people,
      icon: Users,
      link: { to: '/admin/indigents' },
    },
    {
      label: t(seesAll ? 'dashboard.aidThisMonth' : 'dashboard.publicAid'),
      value: data.aidThisMonth,
      icon: Gift,
      tone: 'info',
    },
  ]
  if (reviews)
    stats.push({
      label: t('dashboard.waiting'),
      value: waiting.reduce((sum, one) => sum + one.count, 0),
      icon: Inbox,
      tone: 'warning',
      link: { to: '/admin/inbox' },
    })

  return (
    <>
      <Stats stats={stats} />
      <div className="grid items-start gap-4 shell:grid-cols-2 shell:gap-6">
        {reviews && (
          <Panel
            title={t('nav.admin.inbox')}
            empty={t('dashboard.nothingWaits')}
            action={
              <Button size="sm" asChild>
                <Link to="/admin/inbox">{t('dashboard.openInbox')}</Link>
              </Button>
            }
          >
            {waiting.map(({ key, badge, link, count, oldest }) => (
              <PanelRow key={key}>
                <Link {...link} className="flex items-center gap-3 hover:underline">
                  {badge}
                  <b>{formatNumber(count)}</b>
                </Link>
                {oldest && (
                  <span className="text-xs text-muted-foreground">
                    {t('dashboard.oldest', { date: formatDate(oldest) })}
                  </span>
                )}
              </PanelRow>
            ))}
          </Panel>
        )}
        <Panel title={t(seesAll ? 'dashboard.repeats' : 'dashboard.publicRepeats')}>
          {(
            [
              ['overridden', formatNumber(data.overridden), repeats()],
              [
                'area',
                data.overriddenArea ? localName(data.overriddenArea) : '—',
                data.overriddenArea ? repeats({ area: data.overriddenArea.id }) : undefined,
              ],
              [
                'flagged',
                formatNumber(data.flagged),
                { to: '/admin/indigents', search: { flagged: true } as never } satisfies LinkProps,
              ],
            ] as const
          ).map(([key, value, link]) => (
            <PanelRow key={key}>
              {link ? (
                <Link {...link} className="text-primary hover:underline">
                  {t(`dashboard.repeat.${key}`)}
                </Link>
              ) : (
                <span>{t(`dashboard.repeat.${key}`)}</span>
              )}
              <b>{value}</b>
            </PanelRow>
          ))}
        </Panel>
      </div>
    </>
  )
}

function LatestChanges() {
  const { t } = useTranslation()
  const { data } = useQuery(auditQuery({ page: 1 }))
  if (!data) return null
  return (
    <Card className="gap-0 py-0">
      <div className="flex items-center justify-between gap-3 border-b px-6 py-3">
        <h2 className="text-base font-semibold">{t('dashboard.latestChanges')}</h2>
        <Button variant="outline" size="sm" asChild>
          <Link to="/admin/audit">{t('nav.admin.audit')}</Link>
        </Button>
      </div>
      <AuditTable entries={data.items.slice(0, 5)} empty={t('audit.empty')} />
    </Card>
  )
}
