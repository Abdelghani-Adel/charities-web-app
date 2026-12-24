import { createFileRoute, Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { Button } from '@/components/ui/button'
import { IndigentsList } from '@/indigents/indigents-list'
import { NationalIdResult } from '@/indigents/national-id-result'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/charity/indigents/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: IndigentsPage,
})

function IndigentsPage() {
  const { t } = useTranslation()
  return (
    <IndigentsList
      linkTo={(indigentId) => ({ to: '/charity/indigents/$indigentId', params: { indigentId } })}
      actions={
        <Can permission="indigents.request">
          <Button asChild>
            <Link to="/charity/indigents/new">
              <Plus />
              {t('requests.add')}
            </Link>
          </Button>
        </Can>
      }
      unlisted={(nationalId) => <NationalIdResult nationalId={nationalId} />}
    />
  )
}
