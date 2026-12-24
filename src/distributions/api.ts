import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { TFunction } from 'i18next'
import { type Aid, aidKey, type Visibility } from '@/aid/api'
import type { IndigentFilters, IndigentRow } from '@/indigents/api'
import { api, type Page, type Paging, toQuery } from '@/lib/api'
import { formatNumber } from '@/lib/format'
import type { Named } from '@/lib/local-name'
import type { AidCategory } from '@/lists/api'

export const DISTRIBUTION_STATUSES = ['open', 'closed', 'cancelled'] as const
export type DistributionStatus = (typeof DISTRIBUTION_STATUSES)[number]

export interface DistributionBody {
  name: string
  /** The first day, YYYY-MM-DD; it lasts until it is ended */
  date: string
  place: string | null
  categoryId: string
  /** For each person: EGP or a count, as the category is measured; so is the stock */
  value: number
  stock: number | null
  description: string | null
  visibility: Visibility
}

export interface DistributionRow extends DistributionBody {
  id: string
  status: DistributionStatus
  category: Named & Pick<AidCategory, 'id' | 'unitType'>
  /** How many people are on its list, and how many of them received */
  listed: number
  received: number
}

export interface Distribution extends DistributionRow {
  createdBy: string
  /** People can be marked: it is open and its first day has come */
  started: boolean
  /** Handed out so far */
  given: number
  /** How many received on each day so far */
  days: { date: string; received: number }[]
  /** Waiting people who recently received the same, and those of them without a reason */
  recent: number
  undecided: number
}

/** Someone on the list */
export interface Listed {
  indigent: Pick<
    IndigentRow,
    'id' | 'fullName' | 'nationalId' | 'status' | 'isFlagged' | 'district'
  >
  /** Written before the day, for someone who recently received the same */
  reason: string | null
  received: { at: string; by: string; aid: Aid } | null
  /** What they recently received of the same, while they wait */
  recent: Aid[]
}

export const PEOPLE_STATES = ['waiting', 'received', 'recent'] as const
export type PeopleState = (typeof PEOPLE_STATES)[number]

/** Under the aid, so that cancelling someone's aid refreshes the list too. */
const distributionsKey = [...aidKey, 'distributions']

export const distributionsQuery = (filters: { status?: DistributionStatus } & Paging) =>
  queryOptions({
    queryKey: [...distributionsKey, 'list', filters],
    queryFn: () =>
      api.get<Page<DistributionRow> & { counts: Record<DistributionStatus, number> }>(
        `/distributions?${toQuery(filters)}`,
      ),
    placeholderData: keepPreviousData,
  })

export const distributionQuery = (id: string) =>
  queryOptions({
    queryKey: [...distributionsKey, 'one', id],
    queryFn: () => api.get<Distribution>(`/distributions/${id}`),
    // Colleagues mark people meanwhile
    staleTime: 0,
  })

export const peopleQuery = (
  id: string,
  filters: { q: string; state?: PeopleState; page: number },
) =>
  queryOptions({
    queryKey: [...distributionsKey, 'people', id, filters],
    queryFn: () => api.post<Page<Listed>>(`/distributions/${id}/people/search`, filters),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

/** Everyone at once, to print. */
export const sheetQuery = (id: string, state?: PeopleState) =>
  queryOptions({
    queryKey: [...distributionsKey, 'sheet', id, state],
    queryFn: () =>
      api.get<{ distribution: Distribution; people: Listed[] }>(
        `/distributions/${id}/sheet?${toQuery({ state })}`,
      ),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

export interface Added {
  added: number
  already: number
}

export const addPeople = (id: string, indigentIds: string[]) =>
  api.post<Added>(`/distributions/${id}/people`, { indigentIds })

export const addMatching = (id: string, filters: Omit<IndigentFilters, 'page'>) =>
  api.post<Added>(`/distributions/${id}/people/matching`, filters)

export const removePeople = (id: string, indigentIds: string[]) =>
  api.post(`/distributions/${id}/people/remove`, { indigentIds })

export const giveReason = (id: string, indigentIds: string[], reason: string) =>
  api.post(`/distributions/${id}/people/reason`, { indigentIds, reason })

export const setStatus = (id: string, status: DistributionStatus) =>
  api.put(`/distributions/${id}/status`, { status })

/** Today unless a day is given. Fails with DUPLICATE_AID, as recording does, when a reason is needed. */
export const receive = (id: string, indigentId: string, body: { reason?: string; day?: string }) =>
  api.post(`/distributions/${id}/people/${indigentId}/receive`, body)

/** An amount or a count, as the category is measured. */
export const measured = (t: TFunction, { unitType }: Pick<AidCategory, 'unitType'>, value: number) =>
  unitType === 'money' ? t('common.egp', { amount: formatNumber(value) }) : formatNumber(value)
