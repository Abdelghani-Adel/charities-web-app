import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'

export function UserStatusBadge({
  user,
}: {
  user: { isActive: boolean; mustChangePassword: boolean }
}) {
  const { t } = useTranslation()
  if (!user.isActive) return <Badge variant="neutral">{t('users.status.inactive')}</Badge>
  if (user.mustChangePassword)
    return <Badge variant="warning">{t('users.status.pendingPassword')}</Badge>
  return <Badge variant="success">{t('users.status.active')}</Badge>
}
