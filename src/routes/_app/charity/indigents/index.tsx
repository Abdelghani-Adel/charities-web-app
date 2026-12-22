import { createFileRoute, Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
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
        <Button asChild>
          <Link to="/charity/indigents/new">
            <Plus />
            {t('requests.add')}
          </Link>
        </Button>
      }
      unlisted={(nationalId) => <NationalIdResult nationalId={nationalId} />}
    />
  )
}
