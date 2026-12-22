import { queryOptions } from '@tanstack/react-query'
import type { Role } from '@/auth/types'
import { api } from '@/lib/api'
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
  users: CharityUser[]
}

/** Every charity query starts with this key, so one invalidation refreshes them all. */
export const charitiesKey = ['charities']

export const charitiesQuery = queryOptions({
  queryKey: [...charitiesKey, 'list'],
  queryFn: () => api.get<CharityRow[]>('/charities'),
})

export const charityQuery = (id: string) =>
  queryOptions({
    queryKey: [...charitiesKey, id],
    queryFn: () => api.get<Charity>(`/charities/${id}`),
  })

export const charityUsersQuery = (id: string) =>
  queryOptions({
    queryKey: [...charitiesKey, id, 'users'],
    queryFn: () => api.get<CharityUser[]>(`/charities/${id}/users`),
  })
