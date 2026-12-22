import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { Role } from '@/auth/types'
import { api, type Page, toQuery } from '@/lib/api'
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

export const charitiesQuery = (filters: { q: string; page: number }) =>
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

export const charityUsersQuery = (id: string, page: number) =>
  queryOptions({
    queryKey: [...charitiesKey, id, 'users', page],
    queryFn: () => api.get<Page<CharityUser>>(`/charities/${id}/users?page=${page}`),
    placeholderData: keepPreviousData,
  })
