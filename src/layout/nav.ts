import {
  Building2,
  CalendarCheck,
  ChartColumn,
  FileText,
  Gift,
  Heart,
  House,
  IdCard,
  Inbox,
  List,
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
    { key: 'inbox', icon: Inbox, anyOf: ['indigents.review', 'abuse.moderate'] },
    { key: 'charities', icon: Building2, anyOf: ['charities.manage'] },
    { key: 'indigents', icon: Users, anyOf: ['indigents.search'] },
    { key: 'fundraising', icon: Heart },
    { key: 'users', icon: Shield, anyOf: ['admins.manage'] },
    { key: 'lists', icon: Tag, anyOf: ['lists.manage'] },
    { key: 'audit', icon: List, anyOf: ['audit.view'] },
    { key: 'reports', icon: ChartColumn, anyOf: ['reports.view_all'] },
  ],
  charity: [
    { key: DASHBOARD, icon: House },
    { key: 'indigents', icon: Users, anyOf: ['indigents.search'] },
    { key: 'requests', icon: FileText, anyOf: ['indigents.request', 'aid.record'] },
    { key: 'aid', icon: Gift, anyOf: ['aid.record'] },
    { key: 'distributions', icon: CalendarCheck, anyOf: ['aid.record'] },
    { key: 'fundraising', icon: Heart, anyOf: ['indigents.search'] },
    { key: 'abuse', icon: TriangleAlert, anyOf: ['abuse.report'] },
    { key: 'employees', icon: IdCard, anyOf: ['charity.employees.manage'] },
    { key: 'reports', icon: ChartColumn, anyOf: ['reports.view_own'] },
  ],
}

export const visibleNav = (user: CurrentUser, area: Area) =>
  NAV[area].filter((item) => canAny(user, item.anyOf))

export const findSection = (area: Area, key: string) =>
  NAV[area].find((item) => item.key === key && item.key !== DASHBOARD)
