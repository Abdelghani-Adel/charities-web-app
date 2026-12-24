import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api, type Page, type Paging, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'

export const REPORT_TYPES = [
  'duplicate_aid',
  'false_information',
  'selling_aid',
  'aggression',
  'other',
] as const
export type ReportType = (typeof REPORT_TYPES)[number]

export const REPORT_STATUSES = ['pending', 'confirmed', 'rejected'] as const
export type ReportStatus = (typeof REPORT_STATUSES)[number]

export interface AbuseReport {
  id: string
  type: ReportType
  description: string
  /** YYYY-MM-DD, when the charity knows it */
  incidentDate: string | null
  status: ReportStatus
  createdAt: string
  reviewedAt: string | null
  indigent: { id: string; fullName: string; nationalId: string }
  charity: Named & { id: string }
  /** These two only for the reporting charity and moderators */
  submittedBy: string | null
  reviewNote: string | null
}

export interface ReportToReview extends AbuseReport {
  /** Other reports about the same person */
  others: Record<ReportStatus, number>
}

export const sendReport = (body: {
  indigentId: string
  type: string
  description: string
  incidentDate: string | null
}) => api.post<{ id: string }>('/abuse-reports', body)

export const abuseKey = ['abuse']

export interface ReportFilters extends Paging {
  /** Only what the user's own charity reported */
  from?: 'own'
  indigentId?: string
  status?: ReportStatus
  type?: ReportType
}

export const reportsQuery = (filters: ReportFilters) =>
  queryOptions({
    queryKey: [...abuseKey, 'list', filters],
    queryFn: () =>
      api.get<Page<AbuseReport> & { counts: Record<ReportStatus, number> }>(
        `/abuse-reports?${toQuery(filters)}`,
      ),
    placeholderData: keepPreviousData,
  })

export const reportQuery = (id: string) =>
  queryOptions({
    queryKey: [...abuseKey, 'report', id],
    queryFn: () => api.get<ReportToReview>(`/abuse-reports/${id}`),
  })
