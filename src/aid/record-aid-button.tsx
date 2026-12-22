import { Link } from '@tanstack/react-router'
import { Gift } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { Button } from '@/components/ui/button'

/** Opens the record form, for one person when started from their file. */
export function RecordAidButton({ indigentId }: { indigentId?: string }) {
  const { t } = useTranslation()
  return (
    <Can permission="aid.record">
      <Button asChild>
        <Link to="/charity/aid/new" search={{ for: indigentId }}>
          <Gift />
          {t('aid.record')}
        </Link>
      </Button>
    </Can>
  )
}
