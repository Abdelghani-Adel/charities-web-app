import { queryOptions } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Named } from '@/lib/local-name'

export interface ListItem extends Named {
  id: string
  /** Off entries are not offered in forms but stay on the records that have them */
  isActive: boolean
  /** How many records have it; only for who manages the lists */
  uses?: Record<string, number>
}

export const UNIT_TYPES = ['money', 'quantity'] as const
export type UnitType = (typeof UNIT_TYPES)[number]

export interface AidCategory extends ListItem {
  unitType: UnitType
  duplicateWindowDays: number
}

export interface Lists {
  indigentTypes: ListItem[]
  districts: ListItem[]
  aidCategories: AidCategory[]
}
export type ListKey = keyof Lists

/** The path of each list in the API */
export const LIST_PATH: Record<ListKey, string> = {
  indigentTypes: 'indigent-types',
  districts: 'districts',
  aidCategories: 'aid-categories',
}

export const listsKey = ['lists']

export const listsQuery = queryOptions({
  queryKey: listsKey,
  queryFn: () => api.get<Lists>('/lists'),
})

/** What a form offers: entries that are on, and those the record already has. */
export const offered = <T extends ListItem>(items: T[], chosen: readonly string[]) =>
  items.filter((item) => item.isActive || chosen.includes(item.id))
