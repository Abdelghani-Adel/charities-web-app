import type { CurrentUser, Permission, Role } from '@/auth/types'

const PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: [
    'admins.manage',
    'charities.manage',
    'users.reset_password',
    'charity.profile.manage',
    'charity.employees.manage',
    'charity.employees.grant',
    'audit.view',
    'indigents.search',
    'indigents.review',
    'indigents.import',
    'abuse.moderate',
    'fundraising.contribute',
    'lists.manage',
    'reports.view_all',
  ],
  admin: ['indigents.search', 'fundraising.contribute'],
  charity_owner: [
    'indigents.search',
    'indigents.request',
    'reports.view_own',
    'aid.record',
    'distributions.manage',
    'abuse.report',
    'fundraising.manage',
    'fundraising.contribute',
    'charity.profile.manage',
    'charity.employees.manage',
    'charity.employees.grant',
    'users.reset_password',
  ],
  charity_employee: [
    'indigents.search',
    'indigents.request',
    'aid.record',
    'abuse.report',
    'fundraising.contribute',
    'reports.view_own',
  ],
}

/** A user as GET /auth/me would return them. */
export function makeUser(role: Role, overrides: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: 'u1',
    username: 'tester',
    fullName: 'Test User',
    role,
    charity: role.startsWith('charity')
      ? { id: 'c1', nameAr: 'جمعية الخير', nameEn: 'Al Kheir', status: 'active' }
      : null,
    permissions: PERMISSIONS[role],
    mustChangePassword: false,
    preferredLanguage: 'ar',
    ...overrides,
  }
}
