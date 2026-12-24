import { useQuery } from '@tanstack/react-query'
import { parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
import { ClearFilters } from '@/components/clear-filters'
import { Pager } from '@/components/pager'
import { StatusFilter } from '@/components/status-filter'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useFilters } from '@/lib/use-filters'
import { notificationsQuery, READ_STATUSES } from './api'
import { NotificationLink } from './notification-link'
import { useMarkRead } from './use-mark-read'

export function NotificationsList() {
  const { t } = useTranslation()
  const { filters, setFilters, page, paging, setPage, filtered } = useFilters({
    status: parseAsStringLiteral(READ_STATUSES),
  })
  const { data, error } = useQuery(
    notificationsQuery({ status: filters.status ?? undefined, ...paging }),
  )
  const markRead = useMarkRead()
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-3 border-b p-3 sm:flex-row sm:items-center">
        <StatusFilter
          statuses={READ_STATUSES}
          counts={data.counts}
          label={(status) => t(`notifications.status.${status}`)}
          value={filters.status ?? 'all'}
          onValueChange={(status) => setFilters({ status: status === 'all' ? null : status })}
        />
        <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        {!!data.counts.unread && (
          <Button
            variant="outline"
            className="self-start"
            disabled={markRead.isPending}
            onClick={() => markRead.mutate(undefined)}
          >
            {t('notifications.readAll')}
          </Button>
        )}
      </div>
      {data.items.length ? (
        <ul className="divide-y">
          {data.items.map((item) => (
            <li key={item.id}>
              <NotificationLink
                item={item}
                className="px-6 py-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-6 py-10 text-center text-muted-foreground">
          {t(filtered ? 'notifications.noMatch' : 'notifications.empty')}
        </p>
      )}
      <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
    </Card>
  )
}
