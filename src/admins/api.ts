import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { Permission } from '@/auth/types'
import { api, type Page, type Paging, toQuery } from '@/lib/api'

/** What the super admin can hand to an admin (backend-core: auth/permissions.ts). */
export const ADMIN_GRANTABLE = [
  'lists.manage',
  'indigents.review',
  'charities.manage',
  'users.reset_password',
  'abuse.moderate',
  'reports.view_all',
  'audit.view',
] as const satisfies readonly Permission[]

/** What an owner, or the super admin, can hand to one employee of the charity. */
export const EMPLOYEE_GRANTABLE = [
  'fundraising.manage',
  'distributions.manage',
] as const satisfies readonly Permission[]

export type Grantable = (typeof ADMIN_GRANTABLE | typeof EMPLOYEE_GRANTABLE)[number]

export interface Admin {
  id: string
  fullName: string
  username: string
  phone: string | null
  isActive: boolean
  mustChangePassword: boolean
  lastLoginAt: string | null
  permissions: Grantable[]
}

export const adminsKey = ['admins']

export const adminsQuery = (paging: Paging) =>
  queryOptions({
    queryKey: [...adminsKey, paging],
    queryFn: () => api.get<Page<Admin>>(`/admins?${toQuery(paging)}`),
    placeholderData: keepPreviousData,
  })

/** Translation key: permission names hold a dot, which separates keys there. */
export const permissionKey = (permission: Grantable) =>
  `admins.permission.${permission.replace('.', '_')}`
