import { createFileRoute, type LinkProps } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ForbiddenError, requireAny } from '@/auth/access'
import { PageHeader } from '@/components/page-header'
import { distributionQuery } from '@/distributions/api'
import { DistributionForm } from '@/distributions/distribution-form'

export const Route = createFileRoute('/_app/charity/distributions/$distributionId/edit')({
  beforeLoad: ({ context }) => requireAny(context.user, 'distributions.manage'),
  loader: async ({ context, params }) => {
    // Fresh, since the first person to receive fixes half of the form
    const item = await context.queryClient.fetchQuery(distributionQuery(params.distributionId))
    if (item.status !== 'open') throw new ForbiddenError()
    return item
  },
  component: EditDistributionPage,
})

function EditDistributionPage() {
  const { t } = useTranslation()
  const item = Route.useLoaderData()
  const back: LinkProps = {
    to: '/charity/distributions/$distributionId',
    params: { distributionId: item.id },
  }
  return (
    <>
      <PageHeader title={t('distributions.edit.title')} back={back} />
      <DistributionForm item={item} back={back} />
    </>
  )
}
