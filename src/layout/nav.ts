import {
  Building2,
  ChartColumn,
  FileText,
  Gift,
  Heart,
  House,
  Inbox,
  List,
  Search,
  Shield,
  Tag,
  TriangleAlert,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { canAny } from '@/auth/access'
import type { Area, CurrentUser, Permission } from '@/auth/types'

export interface NavItem {
  /** URL segment under the area, and the i18n key under nav.<area> */
  key: string
  icon: LucideIcon
  /** Shown to users holding any of these; to everyone in the area when left out */
  anyOf?: readonly Permission[]
}

export const DASHBOARD = 'dashboard'

/** Sidebar items in the prototype's order. Permissions follow documentations/02-roles-permissions.md. */
export const NAV: Record<Area, readonly NavItem[]> = {
  admin: [
    { key: DASHBOARD, icon: House },
    // Abuse moderators join once abuse reports arrive in the inbox
    { key: 'inbox', icon: Inbox, anyOf: ['indigents.review'] },
    { key: 'charities', icon: Building2, anyOf: ['charities.manage'] },
    { key: 'indigents', icon: Users, anyOf: ['indigents.search'] },
    { key: 'fundraising', icon: Heart },
    { key: 'users', icon: Shield, anyOf: ['admins.manage', 'users.reset_password'] },
    { key: 'categories', icon: Tag, anyOf: ['categories.manage'] },
    { key: 'audit', icon: List, anyOf: ['audit.view'] },
    { key: 'reports', icon: ChartColumn, anyOf: ['reports.view_all'] },
  ],
  charity: [
    { key: DASHBOARD, icon: House },
    { key: 'search', icon: Search, anyOf: ['indigents.search'] },
    { key: 'requests', icon: FileText },
    { key: 'aid', icon: Gift },
    { key: 'fundraising', icon: Heart },
    { key: 'abuse', icon: TriangleAlert },
    { key: 'employees', icon: Users, anyOf: ['charity.employees.manage'] },
    { key: 'reports', icon: ChartColumn },
  ],
}

export const visibleNav = (user: CurrentUser, area: Area) =>
  NAV[area].filter((item) => canAny(user, item.anyOf))

export const findSection = (area: Area, key: string) =>
  NAV[area].find((item) => item.key === key && item.key !== DASHBOARD)
