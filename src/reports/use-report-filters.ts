import { parseAsStringLiteral, type UseQueryStatesKeysMap } from 'nuqs'
import { today } from '@/aid/schemas'
import { parseAsDay, parseAsIdOf, useFilters } from '@/lib/use-filters'
import { PERIODS, resolvePeriod } from './period'

/** The filters all the tabs of a report share, for `useTab`. */
export const REPORT_FILTERS = ['period', 'from', 'to', 'category', 'charity', 'area']

/** The period and category of a report, and what else filters it, kept in the address. */
export function useReportFilters<T extends UseQueryStatesKeysMap>(
  categories: { id: string }[],
  more: T,
) {
  const state = useFilters({
    period: parseAsStringLiteral(PERIODS),
    from: parseAsDay,
    to: parseAsDay,
    category: parseAsIdOf(categories),
    ...more,
  })
  const { from, to } = state.filters as { from: string | null; to: string | null }
  const chosen = state.filters.period as (typeof PERIODS)[number] | null
  // Dates alone are enough to mean them
  const period = chosen ?? (from || to ? 'custom' : PERIODS[0])
  return { ...state, period, days: resolvePeriod(period, { from, to }, today()) }
}
