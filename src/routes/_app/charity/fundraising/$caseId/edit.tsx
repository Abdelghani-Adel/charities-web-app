import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, type LinkProps } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ForbiddenError, requireAny } from '@/auth/access'
import { PageHeader } from '@/components/page-header'
import { caseQuery, isRunning } from '@/fundraising/api'
import { CaseForm } from '@/fundraising/case-form'

export const Route = createFileRoute('/_app/charity/fundraising/$caseId/edit')({
  beforeLoad: ({ context }) => requireAny(context.user, 'fundraising.manage'),
  loader: async ({ context, params }) => {
    const item = await context.queryClient.ensureQueryData(caseQuery(params.caseId))
    if (item.charity.id !== context.user.charity?.id || !isRunning(item)) throw new ForbiddenError()
  },
  component: EditCasePage,
})

function EditCasePage() {
  const { t } = useTranslation()
  const { caseId } = Route.useParams()
  const { data: item } = useSuspenseQuery(caseQuery(caseId))
  const back: LinkProps = { to: '/charity/fundraising/$caseId', params: { caseId } }
  return (
    <>
      <PageHeader title={t('fundraising.edit.action')} back={back} />
      <CaseForm person={item.indigent} item={item} back={back} />
    </>
  )
}
