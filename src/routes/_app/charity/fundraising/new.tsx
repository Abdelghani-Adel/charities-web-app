import { createFileRoute, type LinkProps, redirect } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { requireAny } from '@/auth/access'
import { PageHeader } from '@/components/page-header'
import { CaseForm } from '@/fundraising/case-form'
import { indigentQuery } from '@/indigents/api'

export const Route = createFileRoute('/_app/charity/fundraising/new')({
  beforeLoad: ({ context }) => requireAny(context.user, 'fundraising.manage'),
  // The person whose file it was started from
  validateSearch: z.object({ for: z.uuid().optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ id: search.for }),
  loader: ({ context, deps }) => {
    if (!deps.id) throw redirect({ to: '/charity/fundraising' })
    return context.queryClient.ensureQueryData(indigentQuery(deps.id))
  },
  component: NewCasePage,
})

function NewCasePage() {
  const { t } = useTranslation()
  const person = Route.useLoaderData()
  const back: LinkProps = {
    to: '/charity/indigents/$indigentId',
    params: { indigentId: person.id },
  }
  return (
    <>
      <PageHeader title={t('fundraising.new.title')} back={back} />
      <CaseForm person={person} back={back} />
    </>
  )
}
