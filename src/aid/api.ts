import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api, type Page, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'

export const VISIBILITIES = ['public', 'private'] as const
export type Visibility = (typeof VISIBILITIES)[number]

export const AID_STATUSES = ['active', 'cancelled'] as const
export type AidStatus = (typeof AID_STATUSES)[number]

export interface Aid {
  id: string
  /** YYYY-MM-DD */
  aidDate: string
  /** EGP, or a count: one of the two, as the category is measured */
  amount: number | null
  quantity: number | null
  description: string | null
  notes: string | null
  visibility: Visibility
  /** Why it was given despite a warning; hidden from other charities */
  duplicateOverrideReason: string | null
  status: AidStatus
  /** Hidden from other charities too */
  cancelReason: string | null
  category: Named & { id: string }
  charity: Named & { id: string }
}

/** A row of the charity's own list */
export interface GivenAid extends Aid {
  indigent: { id: string; fullName: string }
  recordedBy: string
}

export interface AidDetails {
  categoryId: string
  /** For each person */
  value: number
  aidDate: string
  visibility: Visibility
  description: string
  notes: string
}

export interface AidBody extends AidDetails {
  people: { indigentId: string; reason?: string }[]
}

/** Details of the DUPLICATE_AID error: nothing was saved, these people need a reason */
export interface DuplicateAid {
  days: number
  warnings: { indigentId: string; aid: Aid[] }[]
}

export const recordAid = (body: AidBody) =>
  api.post<{ records: { id: string; indigentId: string; warned: boolean }[] }>('/aid', body)

/** Fails with DUPLICATE_AID, as recording does, when a new category or date needs a reason. */
export const correctAid = (id: string, body: AidDetails & { reason?: string }) =>
  api.put(`/aid/${id}`, body)

export const cancelAid = (id: string, reason: string) => api.post(`/aid/${id}/cancel`, { reason })

export const aidKey = ['aid']

export interface AidFilters {
  /** YYYY-MM */
  month?: string
  categoryId?: string
  visibility?: Visibility
  status?: AidStatus
  page: number
}

export const givenAidQuery = (filters: AidFilters) =>
  queryOptions({
    queryKey: [...aidKey, 'given', filters],
    queryFn: () =>
      api.get<Page<GivenAid> & { money: number; cancelled: number }>(`/aid?${toQuery(filters)}`),
    placeholderData: keepPreviousData,
  })

export const aidHistoryQuery = (
  indigentId: string,
  filters: { categoryId?: string; page: number },
) =>
  queryOptions({
    queryKey: [...aidKey, 'history', indigentId, filters],
    queryFn: () => api.get<Page<Aid>>(`/indigents/${indigentId}/aid?${toQuery(filters)}`),
    placeholderData: keepPreviousData,
  })
