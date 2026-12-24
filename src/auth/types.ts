export type Role = 'super_admin' | 'admin' | 'charity_owner' | 'charity_employee'

/** Permission names from the API's catalogue (backend-core: auth/permissions.ts). */
export type Permission =
  | 'admins.manage'
  | 'charities.manage'
  | 'users.reset_password'
  | 'charity.profile.manage'
  | 'charity.employees.manage'
  | 'charity.employees.grant'
  | 'audit.view'
  | 'indigents.search'
  | 'indigents.request'
  | 'indigents.review'
  | 'indigents.import'
  | 'aid.record'
  | 'distributions.manage'
  | 'abuse.report'
  | 'abuse.moderate'
  | 'fundraising.manage'
  | 'fundraising.contribute'
  | 'lists.manage'
  | 'reports.view_all'
  | 'reports.view_own'

/** The signed-in user, as GET /auth/me returns it. */
export interface CurrentUser {
  id: string
  username: string
  fullName: string
  role: Role
  charity: { id: string; nameAr: string; nameEn: string | null; status: string } | null
  permissions: Permission[]
  mustChangePassword: boolean
  preferredLanguage: 'ar' | 'en'
}

/** The two halves of the app: platform administration and charity work. */
export type Area = 'admin' | 'charity'
