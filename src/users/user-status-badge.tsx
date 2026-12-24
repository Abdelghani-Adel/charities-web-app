import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'

/** The usual state is plain text, so that the exceptions stand out. */
export function UserStatusBadge({
  user,
}: {
  user: { isActive: boolean; mustChangePassword: boolean }
}) {
  const { t } = useTranslation()
  if (!user.isActive) return <Badge variant="neutral">{t('users.status.inactive')}</Badge>
  if (user.mustChangePassword)
    return <Badge variant="warning">{t('users.status.pendingPassword')}</Badge>
  return <span className="text-muted-foreground">{t('users.status.active')}</span>
}
