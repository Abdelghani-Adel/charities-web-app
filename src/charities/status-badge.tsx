import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { CharityStatus } from './api'

export function CharityStatusBadge({ status }: { status: CharityStatus }) {
  const { t } = useTranslation()
  return (
    <Badge variant={status === 'active' ? 'success' : 'neutral'}>
      {t(`charities.status.${status}`)}
    </Badge>
  )
}
