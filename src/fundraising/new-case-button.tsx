import { Link } from '@tanstack/react-router'
import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { Button } from '@/components/ui/button'

/** Opens a case for the person whose file is open (UC-09). */
export function NewCaseButton({ indigentId }: { indigentId: string }) {
  const { t } = useTranslation()
  return (
    <Can permission="fundraising.manage">
      <Button variant="outline" asChild>
        <Link to="/charity/fundraising/new" search={{ for: indigentId }}>
          <Heart />
          {t('fundraising.new.action')}
        </Link>
      </Button>
    </Can>
  )
}
