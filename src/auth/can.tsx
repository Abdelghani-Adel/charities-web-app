import type { ReactNode } from 'react'
import { can } from './access'
import type { Permission } from './types'
import { useUser } from './use-user'

/** Shows its children only to users who hold the permission. The API still checks every request. */
export function Can({ permission, children }: { permission: Permission; children: ReactNode }) {
  return can(useUser(), permission) ? children : null
}
