import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { RequestType } from '@/indigents/api'
import { api, type Page, type Paging, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'

export type NotificationType =
  | 'request_submitted'
  | 'request_resubmitted'
  | 'request_approved'
  | 'request_rejected'
  | 'request_returned'
  | 'report_submitted'
  | 'report_confirmed'
  | 'report_rejected'
  | 'report_withdrawn'
  | 'case_opened'
  | 'case_funded'

export const READ_STATUSES = ['unread', 'read'] as const
export type ReadStatus = (typeof READ_STATUSES)[number]

export interface Notification {
  id: string
  type: NotificationType
  /** The request, abuse report or fundraising case */
  entityId: string
  isRead: boolean
  createdAt: string
  /** Null once the user may no longer see it */
  subject: {
    /** The person's name, or the title of a case */
    name: string
    indigentId: string | null
    /** Requests only */
    requestType: RequestType | null
    /** Sent or opened by the user's own charity */
    own: boolean
    /** Whose request, report or case it is */
    charity: Named | null
    /** What the reviewer wrote */
    note: string | null
  } | null
}

export const notificationsKey = ['notifications']

/** The number on the bell. */
export const unreadCountQuery = queryOptions({
  queryKey: [...notificationsKey, 'count'],
  queryFn: () => api.get<{ count: number }>('/notifications/unread-count'),
  // Stops while the tab is in the background, and asks again on coming back
  refetchInterval: 60_000,
})

export const notificationsQuery = (filters: { status?: ReadStatus } & Paging) =>
  queryOptions({
    queryKey: [...notificationsKey, 'list', filters],
    queryFn: () =>
      api.get<Page<Notification> & { counts: Record<ReadStatus, number> }>(
        `/notifications?${toQuery(filters)}`,
      ),
    // News: what was loaded before is not good enough
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
