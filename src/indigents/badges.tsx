import { Flag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { IndigentStatus, RequestStatus, RequestType } from './api'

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

const TYPE_VARIANT = {
  add: 'primary',
  edit: 'info',
  aid_correct: 'warning',
  aid_cancel: 'destructive',
} as const

export function RequestTypeBadge({ type }: { type: RequestType }) {
  const { t } = useTranslation()
  return <Badge variant={TYPE_VARIANT[type]}>{t(`requests.type.${type}`)}</Badge>
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const { t } = useTranslation()
  return <Badge variant={VARIANT[status]}>{t(`requests.status.${status}`)}</Badge>
}
