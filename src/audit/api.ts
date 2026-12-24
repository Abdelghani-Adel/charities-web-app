import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { Role } from '@/auth/types'
import { api, type Page, type Paging, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'

/** Same groups as the API (backend-core: audit/audit.actions.ts). */
export const ACTION_GROUPS = [
  'requests',
  'indigents',
  'aid',
  'distributions',
  'abuse',
  'fundraising',
  'charities',
  'users',
  'passwords',
  'lists',
  'sign_in',
] as const
export type ActionGroup = (typeof ACTION_GROUPS)[number]

export interface AuditChange {
  field: string
  /** Null when there was nothing; names in place of ids */
  before: unknown
  after: unknown
}

export interface AuditEntry {
  id: string
  createdAt: string
  /** Such as aid.recorded */
  action: string
  entityType: string
  /** Null when someone tried to sign in with an unknown username */
  actor: { id: string; fullName: string; role: Role; charity: Named | null } | null
  /** The reader's permissions do not cover what this is about */
  hidden: boolean
  subject: (Named & { indigentId?: string; caseId?: string }) | null
  changes: AuditChange[]
}

export interface AuditFilters extends Paging {
  /** Left out: every change, without the signing in and out */
  group?: ActionGroup
  actorId?: string
  from?: string
  to?: string
}

export const auditQuery = (filters: AuditFilters) =>
  queryOptions({
    queryKey: ['audit', 'list', filters],
    queryFn: () => api.get<Page<AuditEntry>>(`/audit-log?${toQuery(filters)}`),
    placeholderData: keepPreviousData,
    // Every change anywhere adds to it
    staleTime: 0,
  })

export const auditUsersQuery = queryOptions({
  queryKey: ['audit', 'users'],
  queryFn: () =>
    api.get<{ id: string; fullName: string; charity: (Named & { id: string }) | null }[]>(
      '/audit-log/users',
    ),
})
