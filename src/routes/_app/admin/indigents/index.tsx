import { createFileRoute, Link } from '@tanstack/react-router'
import { FileSpreadsheet, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { Button } from '@/components/ui/button'
import { IndigentsList } from '@/indigents/indigents-list'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/admin/indigents/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: IndigentsPage,
})

function IndigentsPage() {
  const { t } = useTranslation()
  return (
    <IndigentsList
      linkTo={(indigentId) => ({ to: '/admin/indigents/$indigentId', params: { indigentId } })}
      actions={
        <>
          <Can permission="indigents.import">
            <Button variant="outline" asChild>
              <Link to="/admin/indigents/import">
                <FileSpreadsheet />
                {t('indigents.import')}
              </Link>
            </Button>
          </Can>
          <Can permission="indigents.review">
            <Button asChild>
              <Link to="/admin/indigents/new">
                <Plus />
                {t('indigents.add')}
              </Link>
            </Button>
          </Can>
        </>
      }
    />
  )
}
