import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Ban, CircleCheck, SquarePen } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { charitiesKey, charityQuery, type Charity } from '@/charities/api'
import { CharityStatusBadge } from '@/charities/status-badge'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useAction } from '@/lib/use-action'
import { CharityUsers } from '@/users/charity-users'

export const Route = createFileRoute('/_app/admin/charities/$charityId/')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(charityQuery(params.charityId)),
  component: CharityPage,
})

function CharityPage() {
  const { t } = useTranslation()
  const { charityId } = Route.useParams()
  const { data: charity } = useSuspenseQuery(charityQuery(charityId))
  const facts = [
    `${t('charities.columns.license')} ${charity.licenseNumber}`,
    charity.district && localName(charity.district),
    charity.address,
    charity.phone,
    charity.email,
    t('charities.registeredOn', { date: formatDate(charity.createdAt) }),
  ].filter((fact): fact is string => !!fact)

  return (
    <>
      <PageHeader title={charity.nameAr} back={{ to: '/admin/charities' }} />
      <Card>
        <CardContent className="flex flex-col gap-4 shell:flex-row shell:items-center shell:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CharityStatusBadge status={charity.status} />
              {charity.nameEn && <bdi className="font-semibold">{charity.nameEn}</bdi>}
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
              {facts.map((fact) => (
                <li key={fact}>
                  <bdi>{fact}</bdi>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/admin/charities/$charityId/edit" params={{ charityId }}>
                <SquarePen />
                {t('charities.edit')}
              </Link>
            </Button>
            <StatusButton charity={charity} />
          </div>
        </CardContent>
      </Card>
      <CharityUsers charityId={charityId} users={charity.users} />
    </>
  )
}

function StatusButton({ charity }: { charity: Charity }) {
  const { t } = useTranslation()
  const [asking, setAsking] = useState(false)
  const suspend = useAction({
    run: () => api.post(`/charities/${charity.id}/suspend`),
    refresh: charitiesKey,
    done: 'charities.suspend.done',
    onDone: () => setAsking(false),
  })
  const activate = useAction({
    run: () => api.post(`/charities/${charity.id}/activate`),
    refresh: charitiesKey,
    done: 'charities.activate.done',
  })

  return (
    <>
      {charity.status === 'active' ? (
        <Button variant="destructive" onClick={() => setAsking(true)}>
          <Ban />
          {t('charities.suspend.action')}
        </Button>
      ) : (
        <Button disabled={activate.isPending} onClick={() => activate.mutate()}>
          <CircleCheck />
          {t('charities.activate.action')}
        </Button>
      )}
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t('charities.suspend.title', { name: charity.nameAr })}
        text={t('charities.suspend.text')}
        action={t('charities.suspend.action')}
        pending={suspend.isPending}
        onConfirm={() => suspend.mutate()}
      />
    </>
  )
}
