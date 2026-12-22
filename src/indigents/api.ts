import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from '@/lib/api'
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

export type Indigent = IndigentRow &
  Omit<IndigentData, 'districtId' | 'typeIds'> & {
    createdAt: string
    updatedAt: string
    createdByCharity: Named | null
  }

export interface RequestRow {
  id: string
  status: RequestStatus
  nationalId: string
  fullName: string
  /** Set once approved */
  indigentId: string | null
  submittedAt: string
  submittedBy: string
  reviewedAt: string | null
  reviewNote: string | null
  charity: Named | null
}

export interface AddRequest extends RequestRow {
  data: IndigentData
  /** People who may be the same person or family; reviewers only */
  similar: { id: string; fullName: string; nationalId: string; reason: 'phone' | 'name' }[]
}

export type LookupResult =
  | { result: 'found'; indigent: IndigentRow }
  | { result: 'pending' | 'changes_requested'; requestId: string | null }
  | { result: 'none' }

interface Page<T> {
  total: number
  pageSize: number
  items: T[]
}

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
  /** Only people the user's own charity gave aid to */
  served?: boolean
  page: number
}

export const indigentsQuery = (filters: IndigentFilters) =>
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

export const requestsQuery = (filters: { status?: RequestStatus; page: number }) =>
  queryOptions({
    queryKey: [...registryKey, 'requests', filters],
    queryFn: () => {
      const query = new URLSearchParams({ page: String(filters.page) })
      if (filters.status) query.set('status', filters.status)
      return api.get<Page<RequestRow> & { counts: Record<RequestStatus, number> }>(
        `/indigent-requests?${query}`,
      )
    },
    placeholderData: keepPreviousData,
  })

export const requestQuery = (id: string) =>
  queryOptions({
    queryKey: [...registryKey, 'request', id],
    queryFn: () => api.get<AddRequest>(`/indigent-requests/${id}`),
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
