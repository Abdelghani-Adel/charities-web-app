import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Ban, CalendarClock, CircleCheck, Printer, RotateCcw, SquarePen, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { aidKey } from '@/aid/api'
import { can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDay, formatNumber } from '@/lib/format'
import { useAction } from '@/lib/use-action'
import { useTab } from '@/lib/use-filters'
import { ReportTotals } from '@/reports/report-parts'
import { type Distribution, distributionQuery, measured, setStatus } from './api'
import { DistributionDays, DistributionFacts, DistributionStatusBadge } from './distribution-parts'
import { PeopleList } from './people-list'

/** One distribution: preparing its list, marking who received, and what came of it. */
export function DistributionPage({ id }: { id: string }) {
  const { t } = useTranslation()
  const manages = can(useUser(), 'distributions.manage')
  const { data: item } = useSuspenseQuery(distributionQuery(id))
  const open = item.status === 'open'
  return (
    <>
      <PageHeader title={item.name} back={{ to: '/charity/distributions' }}>
        <DistributionStatusBadge status={item.status} />
        <Button variant="outline" asChild>
          <Link to="/charity/distributions/$distributionId/print" params={{ distributionId: id }}>
            <Printer />
            {t('distributions.sheet.action')}
          </Link>
        </Button>
        {manages && <ManageActions item={item} />}
      </PageHeader>
      <DistributionFacts item={item} />
      <DistributionTotals item={item} />
      <DistributionDays item={item} />
      {item.listed > 0 && <Progress item={item} />}
      {open && <Notices item={item} />}
      {open && manages ? (
        <Sections item={item} />
      ) : (
        <PeopleList item={item} mode="receive" />
      )}
    </>
  )
}

/** Stays in sight above the people, to see each receipt counted. */
function Progress({ item: { received, listed } }: { item: Distribution }) {
  const { t } = useTranslation()
  const label = t('distributions.progress', {
    received: formatNumber(received),
    listed: formatNumber(listed),
  })
  return (
    <div className="sticky top-0 z-10 -my-2 flex items-center gap-4 bg-background py-2">
      <span className="shrink-0 font-semibold">{label}</span>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={received}
        aria-valuemax={listed}
        className="h-2 flex-1 overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full rounded-full bg-success transition-[width] duration-400 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{ width: `${(received / listed) * 100}%` }}
        />
      </div>
    </div>
  )
}

export function DistributionTotals({ item }: { item: Distribution }) {
  const { t } = useTranslation()
  const waiting = item.listed - item.received
  const last =
    item.stock === null
      ? (['given', item.given] as const)
      : item.given > item.stock
        ? (['over', item.given - item.stock] as const)
        : (['left', item.stock - item.given] as const)
  return (
    <ReportTotals
      totals={[
        [t('distributions.totals.listed'), formatNumber(item.listed)],
        [t('distributions.totals.received'), formatNumber(item.received)],
        [
          t(`distributions.totals.${item.status === 'closed' ? 'absent' : 'waiting'}`),
          formatNumber(waiting),
        ],
        [t(`distributions.totals.${last[0]}`), measured(t, item.category, last[1])],
      ]}
    />
  )
}

/** The owner's two jobs. The first tab is the one for today; with nobody listed yet, that is preparing. */
function Sections({ item }: { item: Distribution }) {
  const { t } = useTranslation()
  const tabs = item.started && item.listed ? (['receive', 'prepare'] as const) : (['prepare', 'receive'] as const)
  const [tab, setTab] = useTab<'receive' | 'prepare'>(tabs)
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList aria-label={t('distributions.tabs.label')}>
        {tabs.map((one) => (
          <TabsTrigger key={one} value={one}>
            {t(`distributions.tabs.${one}`)}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((one) => (
        <TabsContent key={one} value={one} className="flex flex-col gap-4">
          <PeopleList item={item} mode={one} />
        </TabsContent>
      ))}
    </Tabs>
  )
}

function Notices({ item }: { item: Distribution }) {
  const { t } = useTranslation()
  const manages = can(useUser(), 'distributions.manage')
  const waiting = item.listed - item.received
  const needed = waiting * item.value
  const left = item.stock === null ? null : item.stock - item.given
  return (
    <>
      {!item.started && (
        <Alert variant="info">
          <CalendarClock />
          <AlertDescription>
            {t('distributions.notStarted', { date: formatDay(item.date) })}
          </AlertDescription>
        </Alert>
      )}
      {manages && !!item.undecided && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertDescription>
            {t('distributions.undecided', { shown: formatNumber(item.undecided) })}{' '}
            {t('distributions.undecidedHint')}{' '}
            <Link
              to="/charity/distributions/$distributionId"
              params={{ distributionId: item.id }}
              // The first tab has no name in the address
              search={{ tab: item.started ? 'prepare' : undefined, state: 'recent' } as never}
            >
              {t('distributions.showRecent')}
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {left !== null && waiting > 0 && needed > left && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertDescription>
            {t('distributions.short', {
              needed: measured(t, item.category, needed),
              // Below zero when more was given than there was
              left: measured(t, item.category, Math.max(0, left)),
            })}
          </AlertDescription>
        </Alert>
      )}
    </>
  )
}

function ManageActions({ item }: { item: Distribution }) {
  const { t } = useTranslation()
  const [asking, setAsking] = useState(false)
  // With nobody served there is nothing to end, only to call off
  const [key, status] = item.received
    ? (['end', 'closed'] as const)
    : (['cancel', 'cancelled'] as const)
  const change = useAction({
    run: () => setStatus(item.id, status),
    refresh: aidKey,
    done: `distributions.${key}.done`,
    onDone: () => setAsking(false),
  })
  const reopen = useAction({
    run: () => setStatus(item.id, 'open'),
    refresh: aidKey,
    done: 'distributions.reopen.done',
  })
  if (item.status !== 'open')
    return (
      <Button variant="outline" disabled={reopen.isPending} onClick={() => reopen.mutate()}>
        <RotateCcw />
        {t('distributions.reopen.action')}
      </Button>
    )
  return (
    <>
      <Button variant="outline" asChild>
        <Link to="/charity/distributions/$distributionId/edit" params={{ distributionId: item.id }}>
          <SquarePen />
          {t('distributions.edit.action')}
        </Link>
      </Button>
      <Button variant="outline" onClick={() => setAsking(true)}>
        {key === 'end' ? <CircleCheck /> : <Ban />}
        {t(`distributions.${key}.action`)}
      </Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t(`distributions.${key}.title`)}
        text={t(`distributions.${key}.text`)}
        action={t(`distributions.${key}.action`)}
        dismiss={t('common.back')}
        pending={change.isPending}
        onConfirm={() => change.mutate()}
      />
    </>
  )
}
