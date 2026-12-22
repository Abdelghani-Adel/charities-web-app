import { createFileRoute, Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { requestsQuery } from '@/indigents/api'
import { RequestsTable } from '@/indigents/requests-table'

export const Route = createFileRoute('/_app/charity/requests/')({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(requestsQuery({ status: undefined, page: 1 })),
  component: MyRequestsPage,
})

function MyRequestsPage() {
  const { t } = useTranslation()
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">{t('requests.mine')}</p>
        {/* Adding starts with a search, so nobody is entered twice */}
        <Button asChild>
          <Link to="/charity/search">
            <Plus />
            {t('requests.add')}
          </Link>
        </Button>
      </div>
      <RequestsTable
        side="charity"
        linkTo={({ id }) => ({ to: '/charity/requests/$requestId', params: { requestId: id } })}
      />
    </>
  )
}
