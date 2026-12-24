import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { Grantable } from '@/admins/api'
import type { Role } from '@/auth/types'
import { api, type Page, type Paging, toQuery } from '@/lib/api'
import type { Named } from '@/lib/local-name'

export type CharityStatus = 'active' | 'suspended'

export interface CharityRow {
  id: string
  nameAr: string
  nameEn: string | null
  licenseNumber: string
  status: CharityStatus
  district: Named | null
  ownerName: string | null
  userCount: number
}

export interface CharityUser {
  id: string
  fullName: string
  username: string
  phone: string | null
  role: Extract<Role, 'charity_owner' | 'charity_employee'>
  isActive: boolean
  mustChangePassword: boolean
  lastLoginAt: string | null
  /** What is switched on for an employee; empty for an owner, who may do everything */
  permissions: Grantable[]
}

export interface Charity {
  id: string
  nameAr: string
  nameEn: string | null
  licenseNumber: string
  phone: string | null
  email: string | null
  district: (Named & { id: string }) | null
  address: string | null
  status: CharityStatus
  createdAt: string
}

/** Every charity query starts with this key, so one invalidation refreshes them all. */
export const charitiesKey = ['charities']

export const charitiesQuery = (filters: { q: string } & Paging) =>
  queryOptions({
    queryKey: [...charitiesKey, 'list', filters],
    queryFn: () => api.get<Page<CharityRow>>(`/charities?${toQuery(filters)}`),
    placeholderData: keepPreviousData,
  })

/** All of them, for choosing one in a form */
export const charityOptionsQuery = queryOptions({
  queryKey: [...charitiesKey, 'options'],
  queryFn: () => api.get<(Named & { id: string })[]>('/charities/options'),
})

export const charityQuery = (id: string) =>
  queryOptions({
    queryKey: [...charitiesKey, id],
    queryFn: () => api.get<Charity>(`/charities/${id}`),
  })

export const charityUsersQuery = (id: string, paging: Paging) =>
  queryOptions({
    queryKey: [...charitiesKey, id, 'users', paging],
    queryFn: () => api.get<Page<CharityUser>>(`/charities/${id}/users?${toQuery(paging)}`),
    placeholderData: keepPreviousData,
  })
