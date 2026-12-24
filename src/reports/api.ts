import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { Aid, Visibility } from '@/aid/api'
import type { RequestType } from '@/indigents/api'
import { api, type Page, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'
import type { UnitType } from '@/lists/api'

/** How often aid was given, and the money among it in EGP. Cancelled aid is left out. */
export interface AidTotals {
  times: number
  money: number
}

type Entry = Named & { id: string }

export interface Figures extends AidTotals {
  /** Different people who received it */
  people: number
  /** Given with a reason, despite a warning of similar recent aid */
  overridden: number
}

export interface ReportSummary {
  figures: Figures
  /** Of the period asked to compare with */
  before: Figures | null
  /** Most frequent first */
  categories: (Entry & { unitType: UnitType } & AidTotals)[]
  /** Whole months (YYYY-MM), empty ones too: at least twelve, so some may be before the period */
  months: ({ month: string } & AidTotals)[]
}

export interface PersonRow extends AidTotals {
  id: string
  fullName: string
  district: Entry | null
  /** YYYY-MM-DD */
  lastAid: string
}

export type RecordRow = Aid & { indigent: { id: string; fullName: string } }

export type CharityRow = Entry & Figures

/** The id is null for people whose area is not known */
export interface AreaRow extends Named, AidTotals {
  id: string | null
  /** People on the list who live there, and those among them who were helped */
  listed: number
  people: number
}

/** One person who received one category from several charities close together */
export interface DuplicateRow extends AidTotals {
  id: string
  charities: number
  lastAid: string
  person: { id: string; fullName: string; district: Entry | null }
  category: Entry
  /** Oldest first */
  aid: Aid[]
}

/** The counts are of all pages */
export type Duplicates = Page<DuplicateRow> & {
  people: number
  money: number
  /** Cases where no charity wrote why it gave again */
  unexplained: number
}

/** Null for what the user's permissions do not cover */
export interface CharityDashboard {
  people: number | null
  aidThisMonth: number | null
  latestAid:
    | {
    id: string
    createdAt: string
    amount: number | null
    visibility: Visibility
    category: Named
    indigent: { id: string; fullName: string }
    recordedBy: string
  }[]
    | null
  requests: { pending: number; toComplete: number } | null
  /** Fundraising cases of every charity that still need money */
  openCases: number | null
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
  overriddenArea: (Named & { id: string }) | null
  /** Null without the permission to decide them */
  requests: (Waiting & { type: RequestType })[] | null
  reports: Waiting | null
}

// Figures change with work all over the app, so each visit asks again
const fresh = { staleTime: 0 }

/** What every part of a report is filtered by. The last two are for the platform's. */
export interface ReportFilters {
  from?: string
  to?: string
  categoryId?: string
  charityId?: string
  districtId?: string
}

/** Which rows of a paged table; all of them (up to 2,000) to print */
export interface RowsAsked {
  sort: string
  page?: number
  whole?: true
}

const reportQuery = <T>(path: string, params: object) =>
  queryOptions({
    queryKey: ['figures', 'report', path, params],
    queryFn: () => api.get<T>(`/reports/${path}?${toQuery(params)}`),
    placeholderData: keepPreviousData,
    ...fresh,
  })

export type Side = 'charity' | 'platform'

export const summaryQuery = (
  side: Side,
  filters: ReportFilters & { compareFrom?: string; compareTo?: string },
) => reportQuery<ReportSummary>(side, filters)

export const peopleQuery = (filters: ReportFilters & RowsAsked) =>
  reportQuery<Page<PersonRow>>('charity/people', filters)

export const recordsQuery = (filters: ReportFilters & RowsAsked) =>
  reportQuery<Page<RecordRow>>('charity/records', filters)

export const charitiesQuery = (filters: ReportFilters) =>
  reportQuery<CharityRow[]>('platform/charities', filters)

export const areasQuery = (filters: ReportFilters) =>
  reportQuery<AreaRow[]>('platform/areas', filters)

export const duplicatesQuery = (filters: ReportFilters & RowsAsked) =>
  reportQuery<Duplicates>('platform/duplicates', filters)

/** Every charity, for the report's filter */
export const charityNamesQuery = queryOptions({
  queryKey: ['figures', 'charity-names'],
  queryFn: () => api.get<Entry[]>('/reports/platform/charity-names'),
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
