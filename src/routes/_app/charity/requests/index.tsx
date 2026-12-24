import { createFileRoute, Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { requireAny } from '@/auth/access'
import { Can } from '@/auth/can'
import { Button } from '@/components/ui/button'
import { RequestsTable } from '@/indigents/requests-table'

export const Route = createFileRoute('/_app/charity/requests/')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.search'),
  component: MyRequestsPage,
})

function MyRequestsPage() {
  const { t } = useTranslation()
  return (
    <>
      <div className="flex flex-col gap-3 print:hidden sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">{t('requests.mine')}</p>
        <Can permission="indigents.request">
          <Button asChild>
            <Link to="/charity/indigents/new">
              <Plus />
              {t('requests.add')}
            </Link>
          </Button>
        </Can>
      </div>
      <RequestsTable
        side="charity"
        linkTo={({ id }) => ({ to: '/charity/requests/$requestId', params: { requestId: id } })}
      />
    </>
  )
}
