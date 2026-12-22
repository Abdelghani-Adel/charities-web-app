import { useQuery } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { aidKey } from '@/aid/api'
import { can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { lookupQuery } from '@/indigents/api'
import { NationalIdResult } from '@/indigents/national-id-result'
import { useAction } from '@/lib/use-action'
import { addPeople } from './api'

/**
 * Someone at the door whose National ID is not on the list. The owner adds a
 * registered person at once; anyone else first needs the usual add request.
 */
export function NotListed({
  distributionId,
  nationalId,
}: {
  distributionId: string
  nationalId: string
}) {
  const { t } = useTranslation()
  const manages = can(useUser(), 'distributions.manage')
  const { data: found, error } = useQuery(lookupQuery(nationalId))
  const add = useAction({
    run: async (indigentId: string) => {
      await addPeople(distributionId, [indigentId])
    },
    refresh: aidKey,
    done: 'distributions.unlisted.done',
  })
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!found) return <PendingPage />
  if (found.result !== 'found')
    return (
      <>
        <NationalIdResult nationalId={nationalId} />
        <p className="text-muted-foreground">{t('distributions.unlisted.hint')}</p>
      </>
    )
  const { indigent } = found
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <p>
          {t('distributions.unlisted.title', { name: indigent.fullName })}{' '}
          {!manages && t('distributions.unlisted.ask')}
        </p>
        {manages && (
          <Button disabled={add.isPending} onClick={() => add.mutate(indigent.id)}>
            <UserPlus />
            {t('distributions.unlisted.add')}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
