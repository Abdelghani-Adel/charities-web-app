import type { Area, CurrentUser, Permission } from './types'

/**
 * What the web app shows to whom. This is convenience only: the API checks
 * every request again and is the one that protects data.
 */

export const areaOf = (user: CurrentUser): Area =>
  user.role === 'super_admin' || user.role === 'admin' ? 'admin' : 'charity'

export const homePath = (user: CurrentUser) => `/${areaOf(user)}` as const

export const can = (user: CurrentUser, permission: Permission) =>
  user.permissions.includes(permission)

/** True when nothing is required, or the user holds at least one of the listed permissions. */
export const canAny = (user: CurrentUser, permissions?: readonly Permission[]) =>
  !permissions?.length || permissions.some((p) => can(user, p))

/** Thrown by route guards; the router shows the "no access" page for it. */
export class ForbiddenError extends Error {
  constructor() {
    super('FORBIDDEN')
    this.name = 'ForbiddenError'
  }
}

export function requireArea(user: CurrentUser, area: Area) {
  if (areaOf(user) !== area) throw new ForbiddenError()
}

/** For a page's beforeLoad: `requireAny(context.user, 'charities.manage')`. */
export function requireAny(user: CurrentUser, ...permissions: Permission[]) {
  if (!canAny(user, permissions)) throw new ForbiddenError()
}

/**
 * Where to go after signing in. A requested path counts only inside the user's
 * own area, which also rules out links to other sites.
 */
export function landingPath(user: CurrentUser, requested?: string) {
  const home = homePath(user)
  if (!requested) return home
  const inside = requested === home || ['/', '?', '#'].some((c) => requested.startsWith(home + c))
  return inside ? requested : home
}
