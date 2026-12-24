import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { Link, type LinkProps, useBlocker } from '@tanstack/react-router'
import { UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { aidKey } from '@/aid/api'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { type IndigentFilters, registryKey } from '@/indigents/api'
import { IndigentsList } from '@/indigents/indigents-list'
import { NationalIdResult } from '@/indigents/national-id-result'
import { errorKey } from '@/lib/error-key'
import { formatNumber } from '@/lib/format'
import { type Added, addMatching, addPeople, distributionQuery } from './api'

type Filters = Omit<IndigentFilters, 'page'>

/** Fills a distribution's list from the shared list: chosen people, or everyone the filters match. */
export function PickPeople({ id }: { id: string }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data: item } = useSuspenseQuery(distributionQuery(id))
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  const [asking, setAsking] = useState<Filters>()
  const add = useMutation({
    mutationFn: (run: () => Promise<Added>) => run(),
    onSuccess: ({ added, already }) => {
      setChosen(new Set())
      toast.success(
        t('distributions.pick.added', {
          added: formatNumber(added),
          already: formatNumber(already),
        }),
      )
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: aidKey }),
        // The list says who is on it now
        queryClient.invalidateQueries({ queryKey: registryKey }),
      ])
    },
    onError: (error) => toast.error(t(errorKey(error))),
    onSettled: () => setAsking(undefined),
  })
  // Only this page knows who is ticked. Filters change the address of the same page
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      !!chosen.size && current.pathname !== next.pathname && next.pathname !== '/login',
    enableBeforeUnload: () => !!chosen.size,
    withResolver: true,
  })
  const back: LinkProps = {
    to: '/charity/distributions/$distributionId',
    params: { distributionId: id },
  }
  return (
    <>
      <PageHeader title={t('distributions.pick.title', { name: item.name })} back={back}>
        <Button variant="outline" asChild>
          <Link {...back}>{t('distributions.pick.done')}</Link>
        </Button>
      </PageHeader>
      <p className="text-muted-foreground">
        {t('distributions.pick.text')} {t('distributions.totals.listed')}:{' '}
        <b>{formatNumber(item.listed)}</b>
      </p>
      <IndigentsList
        selection={{
          distributionId: id,
          has: (one) => chosen.has(one),
          onChange: (people, on) => {
            const next = new Set(chosen)
            for (const one of people) {
              if (on) next.add(one.id)
              else next.delete(one.id)
            }
            setChosen(next)
          },
        }}
        forMatching={(filters) => (
          <Button size="sm" variant="outline" onClick={() => setAsking(filters)}>
            <Users />
            {t('distributions.pick.matching')}
          </Button>
        )}
        unlisted={(nationalId) => <NationalIdResult nationalId={nationalId} />}
      />
      {!!chosen.size && (
        <div className="sticky bottom-4 self-center">
          <Button
            className="h-11 shadow-lg"
            disabled={add.isPending}
            onClick={() => add.mutate(() => addPeople(id, [...chosen]))}
          >
            <UserPlus />
            {t('distributions.pick.chosen', { shown: formatNumber(chosen.size) })}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={!!asking}
        onOpenChange={() => setAsking(undefined)}
        title={t('distributions.pick.matchingTitle')}
        text={t('distributions.pick.matchingText')}
        action={t('distributions.pick.matching')}
        variant="default"
        pending={add.isPending}
        onConfirm={() => asking && add.mutate(() => addMatching(id, asking))}
      />
      <ConfirmDialog
        open={blocker.status === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title={t('distributions.pick.leaveTitle')}
        text={t('distributions.pick.leaveText', { shown: formatNumber(chosen.size) })}
        action={t('distributions.pick.leave')}
        dismiss={t('distributions.pick.stay')}
        pending={false}
        onConfirm={() => blocker.proceed?.()}
      />
    </>
  )
}
