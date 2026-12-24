import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Coins } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { areaOf } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate, formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { caseQuery, isRunning } from './api'
import { CaseActions } from './case-actions'
import { caseMorph, CaseProgress, CaseStatusBadge, OverdueBadge } from './case-parts'
import { ContributionsTable } from './contributions-table'

/** One case with its contributions. The same for both sides of the app. */
export function CasePage({ id }: { id: string }) {
  const { t } = useTranslation()
  const area = areaOf(useUser())
  const { data: item } = useSuspenseQuery(caseQuery(id))
  const running = isRunning(item)
  return (
    <>
      <PageHeader
        title={item.title}
        back={{ to: `/${area}/fundraising`, viewTransition: { types: ['back'] } }}
      >
        <OverdueBadge item={item} />
        <CaseStatusBadge status={item.status} />
      </PageHeader>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_18rem] shell:gap-6">
        <div className="flex min-w-0 flex-col gap-4 shell:gap-6">
          <Card style={caseMorph(id)}>
            <CardContent className="flex flex-col gap-4">
              <p className="text-muted-foreground">
                {[
                  localName(item.charity),
                  t(`fundraising.type.${item.caseType}`),
                  t('fundraising.openedOn', { date: formatDate(item.createdAt) }),
                  item.deadline && t('fundraising.until', { date: formatDay(item.deadline) }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <p className="break-words whitespace-pre-line">{item.description}</p>
              <CaseProgress item={item} large />
              <CaseActions item={item} />
            </CardContent>
          </Card>
          {item.outcomeNote && (
            <Card>
              <CardHeader>
                <CardTitle>{t(`fundraising.close.outcome.${item.status}`)}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="break-words whitespace-pre-line">{item.outcomeNote}</p>
              </CardContent>
            </Card>
          )}
          <ContributionsTable caseId={id} running={running} />
        </div>
        <aside className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('fundraising.fields.indigent')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                to={`/${area}/indigents/$indigentId`}
                params={{ indigentId: item.indigent.id }}
                className="font-semibold text-primary hover:underline"
              >
                {item.indigent.fullName}
              </Link>
              <p className="text-xs text-muted-foreground">{item.indigent.nationalId}</p>
            </CardContent>
          </Card>
          {running && (
            <Alert variant="info">
              <Coins />
              <AlertDescription>{t('fundraising.outside')}</AlertDescription>
            </Alert>
          )}
        </aside>
      </div>
    </>
  )
}
