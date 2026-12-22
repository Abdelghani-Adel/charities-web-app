import { createFileRoute, type LinkProps } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { requireAny } from '@/auth/access'
import { PageHeader } from '@/components/page-header'
import { DistributionForm } from '@/distributions/distribution-form'

export const Route = createFileRoute('/_app/charity/distributions/new')({
  beforeLoad: ({ context }) => requireAny(context.user, 'distributions.manage'),
  component: NewDistributionPage,
})

function NewDistributionPage() {
  const { t } = useTranslation()
  const back: LinkProps = { to: '/charity/distributions' }
  return (
    <>
      <PageHeader title={t('distributions.new.action')} back={back} />
      <DistributionForm back={back} />
    </>
  )
}
