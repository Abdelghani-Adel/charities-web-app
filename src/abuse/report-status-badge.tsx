import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { ReportStatus } from './api'

const VARIANT = { pending: 'warning', confirmed: 'destructive', rejected: 'neutral' } as const

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const { t } = useTranslation()
  return <Badge variant={VARIANT[status]}>{t(`abuse.status.${status}`)}</Badge>
}
