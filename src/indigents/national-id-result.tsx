import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Clock, Plus, SquarePen, UserSearch } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { lookupQuery } from './api'

/**
 * For a charity that searched a National ID the list did not show: hidden by
 * the filters, under review, returned to be completed, or free to add.
 */
export function NationalIdResult({ nationalId }: { nationalId: string }) {
  const { t } = useTranslation()
  const { data: found, error } = useQuery(lookupQuery(nationalId))
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!found) return <PendingPage />

  if (found.result === 'none') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
          <span className="rounded-full bg-muted p-5 text-muted-foreground">
            <UserSearch className="size-8" aria-hidden />
          </span>
          <h2 className="text-base font-semibold">{t('search.none.title')}</h2>
          <p className="max-w-130 text-muted-foreground">{t('search.none.text')}</p>
          <Can permission="indigents.request">
            <Button asChild>
              {/* In the history state, so the ID never shows in the address */}
              <Link to="/charity/indigents/new" state={{ nationalId }}>
                <Plus />
                {t('search.none.add')}
              </Link>
            </Button>
          </Can>
        </CardContent>
      </Card>
    )
  }

  const toComplete = found.result === 'changes_requested'
  return (
    <Alert variant={toComplete ? 'warning' : 'info'}>
      {toComplete ? <SquarePen /> : <Clock />}
      <AlertDescription>
        {t(`search.${found.result}`)}{' '}
        {found.result === 'found' ? (
          <Link to="/charity/indigents/$indigentId" params={{ indigentId: found.indigent.id }}>
            {t('search.open')}
          </Link>
        ) : (
          found.requestId && (
            <Link to="/charity/requests/$requestId" params={{ requestId: found.requestId }}>
              {t('search.openRequest')}
            </Link>
          )
        )}
      </AlertDescription>
    </Alert>
  )
}
