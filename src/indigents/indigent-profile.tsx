import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ReportAbuseButton } from '@/abuse/report-abuse'
import { ReportsTable } from '@/abuse/reports-table'
import { ClearFlagButton } from '@/abuse/undo-actions'
import { AidHistory } from '@/aid/aid-history'
import { aidHistoryQuery } from '@/aid/api'
import { RecordAidButton } from '@/aid/record-aid-button'
import { areaOf } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PersonCases } from '@/fundraising/cases-list'
import { NewCaseButton } from '@/fundraising/new-case-button'
import { formatDate, formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useTab } from '@/lib/use-filters'
import { indigentQuery } from './api'
import { FlagBadge, IndigentStatusBadge } from './badges'
import { EditIndigentButton, EditNotices } from './edit-notice'
import { IndigentFacts } from './indigent-facts'
import { PersonName } from './person-name'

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
  const area = areaOf(useUser())
  const [tab, setTab] = useTab(TABS)
  const { data: person } = useSuspenseQuery(indigentQuery(id))
  return (
    <>
      <PageHeader
        title={<PersonName person={person} />}
        back={{ ...back, viewTransition: true }}
      >
        {/* What the file is mostly opened for */}
        <RecordAidButton indigentId={id} />
        <Button variant="outline" asChild>
          <Link to={`/${area}/indigents/$indigentId/report`} params={{ indigentId: id }}>
            <FileText />
            {t('report.action')}
          </Link>
        </Button>
        {person.isFlagged && <ClearFlagButton person={person} />}
        <ReportAbuseButton person={person} onSent={() => setTab('reports')} />
        <EditIndigentButton person={person} />
        <NewCaseButton indigentId={id} />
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
    <p>
      {last
        ? t('aid.last.text', {
            category: localName(last.category),
            date: formatDay(last.aidDate),
            charity: localName(last.charity),
          })
        : t('aid.last.none')}{' '}
      {last && (
        <button
          type="button"
          className="font-medium text-primary hover:underline"
          onClick={onOpen}
        >
          {t('aid.last.all')}
        </button>
      )}
    </p>
  )
}
