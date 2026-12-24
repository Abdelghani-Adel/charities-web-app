import { createFileRoute, Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { CasesList } from '@/fundraising/cases-list'

export const Route = createFileRoute('/_app/charity/fundraising/')({ component: FundraisingPage })

function FundraisingPage() {
  const { t } = useTranslation()
  return (
    <>
      <p className="print:hidden text-muted-foreground">
        {t('fundraising.outside')}{' '}
        <Can permission="fundraising.manage">
          {t('fundraising.newHint')}{' '}
          <Link to="/charity/indigents" className="font-medium text-primary hover:underline">
            {t('fundraising.findPerson')}
          </Link>
        </Can>
      </p>
      <CasesList />
    </>
  )
}
