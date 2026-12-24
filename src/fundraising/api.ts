import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api, type Page, type Paging, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'

export const CASE_TYPES = ['medical', 'housing', 'education', 'debts', 'other'] as const
export type CaseType = (typeof CASE_TYPES)[number]

export const CASE_STATUSES = ['open', 'funded', 'closed', 'cancelled'] as const
export type CaseStatus = (typeof CASE_STATUSES)[number]

export interface FundraisingCase {
  id: string
  title: string
  caseType: CaseType
  status: CaseStatus
  /** EGP, like what was raised */
  targetAmount: number
  raised: number
  /** YYYY-MM-DD */
  deadline: string | null
  createdAt: string
  charity: Named & { id: string }
  indigent: { id: string; fullName: string; nationalId: string }
}

export interface CaseDetails extends FundraisingCase {
  description: string | null
  /** Why it was closed or cancelled */
  outcomeNote: string | null
}

export interface Contribution {
  id: string
  amount: number
  /** YYYY-MM-DD */
  contributionDate: string
  /** Null for a donor outside the platform */
  charity: (Named & { id: string }) | null
  sourceName: string | null
  notes: string | null
  /** Recorded by the user's own side, which may cancel it */
  own: boolean
  /** Null for a user of another charity */
  recordedBy: string | null
  /** Null when an admin recorded it */
  recordedByCharity: Named | null
  /** Set when it was recorded by mistake; it counts in no total */
  cancelledAt: string | null
  cancelReason: string | null
}

export const isRunning = ({ status }: { status: CaseStatus }) =>
  status === 'open' || status === 'funded'

export const fundraisingKey = ['fundraising']

export interface CaseFilters extends Paging {
  /** Only the cases of the user's own charity */
  from?: 'own'
  indigentId?: string
  status?: CaseStatus
  type?: CaseType
}

export const casesQuery = (filters: CaseFilters) =>
  queryOptions({
    queryKey: [...fundraisingKey, 'list', filters],
    queryFn: () =>
      api.get<Page<FundraisingCase> & { counts: Record<CaseStatus, number> }>(
        `/fundraising?${toQuery(filters)}`,
      ),
    placeholderData: keepPreviousData,
  })

export const caseQuery = (id: string) =>
  queryOptions({
    queryKey: [...fundraisingKey, 'case', id],
    queryFn: () => api.get<CaseDetails>(`/fundraising/${id}`),
  })

export const contributionsQuery = (id: string, paging: Paging) =>
  queryOptions({
    queryKey: [...fundraisingKey, 'contributions', id, paging],
    queryFn: () => api.get<Page<Contribution>>(`/fundraising/${id}/contributions?${toQuery(paging)}`),
    placeholderData: keepPreviousData,
  })
