import { queryOptions } from '@tanstack/react-query'
import type { Permission } from '@/auth/types'
import { api } from '@/lib/api'

/** What the super admin can hand to an admin (backend-core: auth/permissions.ts). */
export const GRANTABLE = [
  'lists.manage',
  'indigents.review',
  'charities.manage',
  'users.reset_password',
  'abuse.moderate',
  'reports.view_all',
  'audit.view',
] as const satisfies readonly Permission[]
export type Grantable = (typeof GRANTABLE)[number]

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

export const adminsQuery = queryOptions({
  queryKey: adminsKey,
  queryFn: () => api.get<Admin[]>('/admins'),
})

/** Translation key: permission names hold a dot, which separates keys there. */
export const permissionKey = (permission: Grantable) =>
  `admins.permission.${permission.replace('.', '_')}`
