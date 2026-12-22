import { Flag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { IndigentStatus, RequestStatus } from './api'

export function IndigentStatusBadge({ status }: { status: IndigentStatus }) {
  const { t } = useTranslation()
  return (
    <Badge variant={status === 'active' ? 'success' : 'neutral'}>
      {t(`indigents.status.${status}`)}
    </Badge>
  )
}

export function FlagBadge() {
  const { t } = useTranslation()
  return (
    <Badge variant="destructive">
      <Flag aria-hidden />
      {t('indigents.flagged')}
    </Badge>
  )
}

const VARIANT = {
  pending: 'warning',
  changes_requested: 'info',
  approved: 'success',
  rejected: 'destructive',
} as const

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const { t } = useTranslation()
  return <Badge variant={VARIANT[status]}>{t(`requests.status.${status}`)}</Badge>
}
