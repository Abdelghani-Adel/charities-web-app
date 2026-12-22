import { cn } from 'cn'
import { Link, type LinkProps } from '@tanstack/react-router'
import { Check, CircleCheckBig, Flag, FlagOff, Heart, type LucideIcon, SquarePen, X } from 'lucide-react'
import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDateTime } from '@/lib/format'
import { localName } from '@/lib/local-name'
import type { Notification, NotificationType } from './api'
import { useMarkRead } from './use-mark-read'

const LOOK: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  request_approved: { icon: Check, tone: 'bg-success-soft text-success' },
  request_rejected: { icon: X, tone: 'bg-destructive/10 text-destructive' },
  request_returned: { icon: SquarePen, tone: 'bg-warning-soft text-warning' },
  report_confirmed: { icon: Flag, tone: 'bg-destructive/10 text-destructive' },
  report_rejected: { icon: FlagOff, tone: 'bg-muted text-muted-foreground' },
  report_withdrawn: { icon: FlagOff, tone: 'bg-muted text-muted-foreground' },
  case_opened: { icon: Heart, tone: 'bg-info-soft text-info' },
  case_funded: { icon: CircleCheckBig, tone: 'bg-success-soft text-success' },
}

function linkTo({ type, entityId, subject }: Notification): LinkProps {
  if (type.startsWith('request_'))
    return { to: '/charity/requests/$requestId', params: { requestId: entityId } }
  if (type.startsWith('case_'))
    return { to: '/charity/fundraising/$caseId', params: { caseId: entityId } }
  // Only confirmed reports show in the person's file
  if (type === 'report_confirmed' && subject?.indigentId)
    return {
      to: '/charity/indigents/$indigentId',
      params: { indigentId: subject.indigentId },
      search: { tab: 'reports' } as never,
    }
  return { to: '/charity/abuse' }
}

function useText({ type, subject }: Notification) {
  const { t } = useTranslation()
  if (!subject) return t('notifications.gone')
  const { name, requestType, own, charity } = subject
  if (requestType)
    return t(`notifications.text.${type}`, { what: t(`notifications.request.${requestType}`, { name }) })
  if (type === 'report_confirmed' && !own) return t('notifications.text.report_confirmed_other', { name })
  return t(`notifications.text.${type}`, { name, charity: charity && localName(charity) })
}

/** One piece of news. Opening it marks it as read. */
export function NotificationLink({
  item,
  className,
  onClick,
  ...props
}: { item: Notification } & Omit<ComponentProps<'a'>, 'href' | 'children'>) {
  const { t } = useTranslation()
  const markRead = useMarkRead()
  const text = useText(item)
  const { icon: Icon, tone } = LOOK[item.type]
  return (
    <Link
      {...props}
      {...linkTo(item)}
      className={cn('flex items-start gap-3', className)}
      onClick={(event) => {
        onClick?.(event)
        if (!item.isRead) markRead.mutate(item.id)
      }}
    >
      <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', tone)}>
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block break-words', !item.isRead && 'font-semibold')}>{text}</span>
        {item.subject?.note && (
          <span className="block text-xs break-words">{item.subject.note}</span>
        )}
        <span className="block text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</span>
      </span>
      {!item.isRead && (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary">
          <span className="sr-only">{t('notifications.status.unread')}</span>
        </span>
      )}
    </Link>
  )
}
