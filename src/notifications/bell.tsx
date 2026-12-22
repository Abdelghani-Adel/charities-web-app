import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Bell } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { canAny } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatNumber } from '@/lib/format'
import { notificationsQuery, unreadCountQuery } from './api'
import { NotificationLink } from './notification-link'
import { useMarkRead } from './use-mark-read'

const LATEST = 6

/** News for charities; for admins, a way to what waits for their decision. */
export function NotificationBell() {
  const user = useUser()
  if (user.charity) return <CharityBell />
  return canAny(user, ['indigents.review', 'abuse.moderate']) ? <InboxBell /> : null
}

function InboxBell() {
  const { t } = useTranslation()
  const { data } = useQuery(unreadCountQuery)
  const count = data?.count ?? 0
  return (
    <Button variant="ghost" size="icon" className="relative" asChild>
      <Link to="/admin/inbox" aria-label={t('notifications.waiting', { number: formatNumber(count) })}>
        <Bell className="size-5" />
        <Count value={count} />
      </Link>
    </Button>
  )
}

function CharityBell() {
  const { t } = useTranslation()
  const { data } = useQuery(unreadCountQuery)
  const count = data?.count ?? 0
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={t('notifications.bell', { number: formatNumber(count) })}
        >
          <Bell className="size-5" />
          <Count value={count} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={16} className="w-90 max-w-[calc(100vw-2rem)]">
        <Latest />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Loaded only once the menu is open. */
function Latest() {
  const { t } = useTranslation()
  const { data, error } = useQuery(notificationsQuery({ page: 1 }))
  const markRead = useMarkRead()
  return (
    <>
      {data?.items.slice(0, LATEST).map((item) => (
        <DropdownMenuItem key={item.id} asChild>
          <NotificationLink item={item} className="items-start gap-3 px-2 py-2.5" />
        </DropdownMenuItem>
      ))}
      {!data?.items.length && (
        <p className="px-2 py-6 text-center text-sm text-muted-foreground">
          {t(error ? 'notifications.failed' : data ? 'notifications.empty' : 'common.loading')}
        </p>
      )}
      <DropdownMenuSeparator />
      {!!data?.counts.unread && (
        <DropdownMenuItem
          className="justify-center py-2"
          onSelect={(event) => {
            // Stays open, to show them read
            event.preventDefault()
            markRead.mutate(undefined)
          }}
        >
          {t('notifications.readAll')}
        </DropdownMenuItem>
      )}
      <DropdownMenuItem className="justify-center py-2 font-semibold" asChild>
        <Link to="/charity/notifications">{t('notifications.showAll')}</Link>
      </DropdownMenuItem>
    </>
  )
}

function Count({ value }: { value: number }) {
  if (!value) return null
  return (
    <span
      aria-hidden
      dir="ltr"
      className="absolute -end-0.5 -top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-destructive px-1 text-[0.6875rem] leading-none font-bold text-white"
    >
      {value > 99 ? '99+' : formatNumber(value)}
    </span>
  )
}
