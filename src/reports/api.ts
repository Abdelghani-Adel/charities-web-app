import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { Visibility } from '@/aid/api'
import type { RequestType } from '@/indigents/api'
import { api, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'

/** How often aid was given, and the money among it in EGP. Cancelled aid is left out. */
export interface AidTotals {
  times: number
  money: number
}

export interface CharityReport extends AidTotals {
  /** Different people who received it */
  people: number
  /** Given with a reason, despite a warning of similar recent aid */
  overridden: number
  /** Most frequent first */
  categories: (Named & { id: string } & AidTotals)[]
  /** From the first month (YYYY-MM) with aid to the last, empty ones too */
  months: ({ month: string } & AidTotals)[]
}

export interface PlatformReport extends CharityReport {
  /** Most frequent first, like the areas */
  charities: (Named & { id: string } & AidTotals)[]
  /** Where the people live; the id is null for those without a known area */
  areas: (Named & { id: string | null; people: number } & AidTotals)[]
}

export interface CharityDashboard {
  people: number
  aidThisMonth: number
  latestAid: {
    id: string
    createdAt: string
    amount: number | null
    visibility: Visibility
    category: Named
    indigent: { id: string; fullName: string }
    recordedBy: string
  }[]
  requests: { pending: number; toComplete: number }
  /** Fundraising cases of every charity that still need money */
  openCases: number
}

interface Waiting {
  count: number
  oldest: string | null
}

export interface PlatformDashboard {
  charities: number
  people: number
  flagged: number
  /** Public aid only, like the next two, without reports.view_all */
  aidThisMonth: number
  /** Given despite a warning in the last 30 days, and where most of it was */
  overridden: number
  overriddenArea: Named | null
  /** Null without the permission to decide them */
  requests: (Waiting & { type: RequestType })[] | null
  reports: Waiting | null
}

// Figures change with work all over the app, so each visit asks again
const fresh = { staleTime: 0 }

export const charityReportQuery = (filters: {
  from?: string
  to?: string
  categoryId?: string
}) =>
  queryOptions({
    queryKey: ['figures', 'charity-report', filters],
    queryFn: () => api.get<CharityReport>(`/reports/charity?${toQuery(filters)}`),
    placeholderData: keepPreviousData,
    ...fresh,
  })

export const platformReportQuery = (filters: {
  from?: string
  to?: string
  categoryId?: string
  charityId?: string
  districtId?: string
}) =>
  queryOptions({
    queryKey: ['figures', 'platform-report', filters],
    queryFn: () => api.get<PlatformReport>(`/reports/platform?${toQuery(filters)}`),
    placeholderData: keepPreviousData,
    ...fresh,
  })

/** Every charity, for the report's filter */
export const charityNamesQuery = queryOptions({
  queryKey: ['figures', 'charity-names'],
  queryFn: () => api.get<(Named & { id: string })[]>('/reports/platform/charities'),
})

export const charityDashboardQuery = queryOptions({
  queryKey: ['figures', 'charity'],
  queryFn: () => api.get<CharityDashboard>('/dashboard/charity'),
  ...fresh,
})

export const platformDashboardQuery = queryOptions({
  queryKey: ['figures', 'platform'],
  queryFn: () => api.get<PlatformDashboard>('/dashboard/platform'),
  ...fresh,
})
