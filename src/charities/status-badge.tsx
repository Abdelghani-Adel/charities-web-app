import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import type { CharityStatus } from './api'

/** The usual state is plain text, so that the exceptions stand out. */
export function CharityStatusBadge({ status }: { status: CharityStatus }) {
  const { t } = useTranslation()
  const text = t(`charities.status.${status}`)
  if (status === 'active') return <span className="text-muted-foreground">{text}</span>
  return <Badge variant="neutral">{text}</Badge>
}
