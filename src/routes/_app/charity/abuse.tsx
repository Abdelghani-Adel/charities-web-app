import { createFileRoute, Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ReportsTable } from '@/abuse/reports-table'
import { requireAny } from '@/auth/access'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useTab } from '@/lib/use-filters'

export const Route = createFileRoute('/_app/charity/abuse')({
  beforeLoad: ({ context }) => requireAny(context.user, 'abuse.report'),
  component: AbusePage,
})

const TABS = ['mine', 'city'] as const

function AbusePage() {
  const { t } = useTranslation()
  const [tab, setTab] = useTab(TABS)
  return (
    <>
      <p className="print:hidden text-muted-foreground">
        {t('abuse.newHint')}{' '}
        <Link to="/charity/indigents" className="font-medium text-primary hover:underline">
          {t('fundraising.findPerson')}
        </Link>
      </p>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="print:hidden" aria-label={t('abuse.tabs.label')}>
          {TABS.map((key) => (
            <TabsTrigger key={key} value={key}>
              {t(`abuse.tabs.${key}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map((key) => (
          <TabsContent key={key} value={key}>
            <ReportsTable view={key} />
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
