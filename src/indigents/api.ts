import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { AbuseReport } from '@/abuse/api'
import { type Aid, aidKey } from '@/aid/api'
import type { FundraisingCase } from '@/fundraising/api'
import { api, type Page, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'

export const MARITAL_STATUSES = ['single', 'married', 'divorced', 'widowed'] as const
export type MaritalStatus = (typeof MARITAL_STATUSES)[number]

export const INDIGENT_STATUSES = ['active', 'inactive', 'moved', 'deceased'] as const
export type IndigentStatus = (typeof INDIGENT_STATUSES)[number]

export const REQUEST_STATUSES = ['pending', 'changes_requested', 'approved', 'rejected'] as const
export type RequestStatus = (typeof REQUEST_STATUSES)[number]

export interface IndigentRow {
  id: string
  nationalId: string
  fullName: string
  birthDate: string
  gender: 'male' | 'female'
  district: (Named & { id: string }) | null
  types: (Named & { id: string })[]
  status: IndigentStatus
  isFlagged: boolean
  /** Already on the distribution the search asked about */
  listed?: boolean
}

/** What a charity fills in about a person, as the API takes and stores it. */
export interface IndigentBody {
  nationalId: string
  fullName: string
  phones: string[]
  districtId: string | null
  typeIds: string[]
  address?: string | null
  maritalStatus: MaritalStatus | null
  dependentsCount: number | null
  occupation?: string | null
  monthlyIncome: number | null
  healthConditions?: string | null
  needsDescription?: string | null
  consentGiven: boolean
}

export type IndigentData = IndigentBody & Pick<IndigentRow, 'birthDate' | 'gender' | 'district' | 'types'>

/** What an edit may change. Only the fields that change are sent; an empty one is null. */
export type IndigentChanges = Partial<Omit<IndigentBody, 'consentGiven'> & { status: IndigentStatus }>

/** An edit request that is not decided yet */
export interface OpenEdit {
  /** Only for who may open it: its own charity and reviewers */
  requestId: string | null
  status: 'pending' | 'changes_requested'
  /** From the user's own charity */
  own: boolean
}

export type Indigent = IndigentRow &
  Omit<IndigentData, 'districtId' | 'typeIds'> & {
    createdAt: string
    updatedAt: string
    createdByCharity: Named | null
    openEdits: OpenEdit[]
  }

export const REQUEST_TYPES = ['add', 'edit', 'aid_correct', 'aid_cancel'] as const
export type RequestType = (typeof REQUEST_TYPES)[number]

export interface RequestRow {
  id: string
  type: RequestType
  status: RequestStatus
  nationalId: string
  fullName: string
  /** What an edit or a correction changes; empty for the others */
  fields: string[]
  /** An add has none until it is approved */
  indigentId: string | null
  submittedAt: string
  submittedBy: string
  reviewedAt: string | null
  reviewNote: string | null
  charity: Named | null
}

export interface AddRequest extends RequestRow {
  type: 'add'
  data: IndigentData
  /** People who may be the same person or family; reviewers only */
  similar: { id: string; fullName: string; nationalId: string; reason: 'phone' | 'name' }[]
}

/** One side of an edit: the changed fields only, with the names behind its choices */
export type EditSide = IndigentChanges & Partial<Pick<IndigentRow, 'district' | 'types'>>

export interface EditRequest extends RequestRow {
  type: 'edit'
  fields: (keyof IndigentChanges)[]
  reason: string
  /** The registry's values: today's while the request is open, those it replaced once decided */
  before: EditSide
  after: EditSide
}

/** One side of a correction: the changed fields only, with the category's name */
export type AidSide = Partial<
  Pick<
    Aid,
    | 'aidDate'
    | 'amount'
    | 'quantity'
    | 'description'
    | 'notes'
    | 'visibility'
    | 'duplicateOverrideReason'
    | 'category'
  > & { categoryId: string }
>

/** A charity's request to change aid it recorded more than 24 hours ago */
export interface AidRequest extends RequestRow {
  type: 'aid_correct' | 'aid_cancel'
  fields: Exclude<keyof AidSide, 'category'>[]
  reason: string
  aid: Aid
  /** As for an edit; both empty for a cancellation */
  before: AidSide
  after: AidSide
  /** Aid of the same category near the new date; reviewers only */
  similar: Aid[]
}

export type LookupResult =
  | { result: 'found'; indigent: IndigentRow }
  | { result: 'pending' | 'changes_requested'; requestId: string | null }
  | { result: 'none' }

/** People and requests change together (an approval adds a person), so they refresh together. */
export const registryKey = ['registry']

export const lookupQuery = (nationalId: string) =>
  queryOptions({
    queryKey: [...registryKey, 'lookup', nationalId],
    queryFn: () => api.post<LookupResult>('/indigents/lookup', { nationalId }),
  })

export interface IndigentFilters {
  q: string
  status?: IndigentStatus
  districtId?: string
  typeId?: string
  /** Only people with a confirmed report */
  flagged?: true
  /** Only people the user's own charity gave aid to */
  served?: boolean
  page: number
}

export const indigentsQuery = (filters: IndigentFilters & { distributionId?: string }) =>
  queryOptions({
    queryKey: [...registryKey, 'list', filters],
    queryFn: () => api.post<Page<IndigentRow>>('/indigents/search', filters),
    placeholderData: keepPreviousData,
  })

export const indigentQuery = (id: string) =>
  queryOptions({
    queryKey: [...registryKey, 'person', id],
    queryFn: () => api.get<Indigent>(`/indigents/${id}`),
  })

export const requestsQuery = (filters: {
  status?: RequestStatus
  type?: RequestType
  page: number
}) =>
  queryOptions({
    queryKey: [...registryKey, 'requests', filters],
    queryFn: () =>
      api.get<Page<RequestRow> & { counts: Record<RequestStatus, number> }>(
        `/indigent-requests?${toQuery(filters)}`,
      ),
    placeholderData: keepPreviousData,
  })

export const requestQuery = (id: string) =>
  queryOptions({
    queryKey: [...registryKey, 'request', id],
    queryFn: () => api.get<AddRequest | EditRequest | AidRequest>(`/indigent-requests/${id}`),
  })

export interface ImportResult {
  accepted: number
  skipped: {
    row: number
    nationalId: string
    fullName: string
    reason: 'invalid' | 'repeated' | 'registered' | 'pending'
    problems: string[]
  }[]
  /** Names in the file that are not on the lists */
  unknown: { districts: string[]; types: string[] }
}

const fileForm = (file: File, fields: Record<string, string> = {}) => {
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) form.set(name, value)
  form.set('file', file)
  return form
}

export const checkImport = (file: File) =>
  api.post<ImportResult>('/indigents/import/check', fileForm(file))

export const runImport = (file: File, charityId: string) =>
  api.post<ImportResult>('/indigents/import', fileForm(file, { charityId, consentGiven: 'true' }))

/** Everything for a person's printed report, not paged. */
export const indigentReportQuery = (
  id: string,
  filters: { from?: string; to?: string; categoryId?: string },
) =>
  queryOptions({
    // Under the aid, so that a correction refreshes it
    queryKey: [...aidKey, 'report', id, filters],
    queryFn: () =>
      api.get<{ aid: Aid[]; reports: AbuseReport[]; cases: FundraisingCase[] }>(
        `/indigents/${id}/report?${toQuery(filters)}`,
      ),
    placeholderData: keepPreviousData,
    // Printed, so always as it is now
    staleTime: 0,
  })
