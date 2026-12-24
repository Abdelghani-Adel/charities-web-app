import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import type { LinkProps } from '@tanstack/react-router'
import { Gift } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ReportsTable } from '@/abuse/reports-table'
import { AidHistory } from '@/aid/aid-history'
import { aidHistoryQuery } from '@/aid/api'
import { today } from '@/aid/schemas'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PersonCases } from '@/fundraising/cases-list'
import { formatDate, formatDay, formatDaysAgo } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useTab } from '@/lib/use-filters'
import { indigentQuery } from './api'
import { FlagBadge, IndigentStatusBadge } from './badges'
import { EditNotices } from './edit-notice'
import { IndigentFacts } from './indigent-facts'
import { PersonName } from './person-name'
import { ProfileActions } from './profile-actions'

const FACTS = {
  person: ['nationalId', 'birthDate', 'gender', 'phones', 'maritalStatus'],
  situation: [
    'types',
    'area',
    'address',
    'dependentsCount',
    'occupation',
    'needsDescription',
  ],
} as const

const TABS = ['details', 'aids', 'cases', 'reports'] as const

/** One person's file. The same for both sides of the app. */
export function IndigentProfile({ id, back }: { id: string; back: LinkProps }) {
  const { t } = useTranslation()
  const [tab, setTab] = useTab(TABS)
  const { data: person } = useSuspenseQuery(indigentQuery(id))
  return (
    <>
      <PageHeader
        title={<PersonName person={person} />}
        back={{ ...back, viewTransition: true }}
      >
        <ProfileActions person={person} onReported={() => setTab('reports')} />
      </PageHeader>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
        <IndigentStatusBadge status={person.status} />
        {person.isFlagged && (
          <button
            type="button"
            className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => setTab('reports')}
          >
            <FlagBadge />
          </button>
        )}
        <span>{t('indigents.addedOn', { date: formatDate(person.createdAt) })}</span>
        {person.createdByCharity && (
          <span>{t('indigents.addedBy', { name: localName(person.createdByCharity) })}</span>
        )}
      </div>
      <LastAid indigentId={id} onOpen={() => setTab('aids')} />
      <EditNotices edits={person.openEdits} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label={t('indigents.tabs.label')}>
          {TABS.map((key) => (
            <TabsTrigger key={key} value={key}>
              {t(`indigents.tabs.${key}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="details" className="grid items-start gap-4 xl:grid-cols-2">
          {(['person', 'situation'] as const).map((group) => (
            <Card key={group}>
              <CardHeader>
                <CardTitle>{t(`indigents.form.${group}`)}</CardTitle>
              </CardHeader>
              <CardContent>
                <IndigentFacts data={person} only={FACTS[group]} />
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="aids">
          <AidHistory indigentId={id} name={person.fullName} />
        </TabsContent>
        <TabsContent value="cases" className="flex flex-col gap-4">
          <PersonCases indigentId={id} />
        </TabsContent>
        <TabsContent value="reports">
          <ReportsTable view="person" indigentId={id} />
        </TabsContent>
      </Tabs>
    </>
  )
}

/** What the file is mostly opened for: whether they had aid recently. */
function LastAid({ indigentId, onOpen }: { indigentId: string; onOpen: () => void }) {
  const { t } = useTranslation()
  // The first page of the tab, newest first
  const { data } = useQuery(aidHistoryQuery(indigentId, { page: 1 }))
  if (!data) return null
  const last = data.items.find((aid) => aid.status === 'active')
  // Only cancelled aid on this page, but there is older: say nothing rather than "none"
  if (!last && data.total > data.items.length) return null
  return (
    <Card className="flex-row flex-wrap items-center gap-4 px-5 py-4">
      <span
        aria-hidden
        className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"
      >
        <Gift className="size-5" />
      </span>
      <div className="me-auto min-w-0">
        <p className="text-muted-foreground">{t('aid.last.title')}</p>
        {last ? (
          <>
            <p className="text-lg font-bold">
              {localName(last.category)} · {formatDaysAgo(last.aidDate, today())}
            </p>
            <p className="text-muted-foreground">
              {formatDay(last.aidDate)} · {localName(last.charity)}
            </p>
          </>
        ) : (
          <p className="font-semibold">{t('aid.last.none')}</p>
        )}
      </div>
      {last && (
        <Button variant="outline" onClick={onOpen}>
          {t('aid.last.all')}
        </Button>
      )}
    </Card>
  )
}
