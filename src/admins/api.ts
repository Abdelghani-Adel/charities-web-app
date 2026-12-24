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

/** What a new employee starts with. */
export const EMPLOYEE_DEFAULTS = [
  'indigents.search',
  'indigents.request',
  'aid.record',
  'abuse.report',
  'fundraising.contribute',
  'reports.view_own',
] as const satisfies readonly Permission[]

/** What an owner, or the super admin, switches on or off for each employee of the charity. */
export const EMPLOYEE_PERMISSIONS = [
  ...EMPLOYEE_DEFAULTS,
  'distributions.manage',
  'fundraising.manage',
] as const satisfies readonly Permission[]

export type Grantable = (typeof ADMIN_GRANTABLE | typeof EMPLOYEE_PERMISSIONS)[number]

/** Permissions of no use without another; the API refuses them alone. */
const requirementOf = (permission: Grantable): Grantable | undefined => {
  if (permission === 'distributions.manage') return 'aid.record'
  const needsRegistry =
    permission !== 'indigents.search' &&
    (EMPLOYEE_PERMISSIONS as readonly Grantable[]).includes(permission)
  return needsRegistry ? 'indigents.search' : undefined
}

/** Switching one on brings what it needs; switching one off takes what needs it. */
export function withRequirements(before: readonly Grantable[], after: readonly Grantable[]) {
  const chosen = new Set(after)
  for (const added of after.filter((one) => !before.includes(one)))
    for (let one: Grantable | undefined = added; one; one = requirementOf(one)) chosen.add(one)
  const met = (one: Grantable): boolean => {
    const needed = requirementOf(one)
    return chosen.has(one) && (!needed || met(needed))
  }
  return [...chosen].filter(met)
}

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
