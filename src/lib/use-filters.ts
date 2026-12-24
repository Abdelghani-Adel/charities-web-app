import { useNavigate } from '@tanstack/react-router'
import {
  createParser,
  parseAsNumberLiteral,
  parseAsStringLiteral,
  type UseQueryStatesKeysMap,
  useQueryState,
  useQueryStates,
  type Values,
} from 'nuqs'

/** Rows on a page, unless another size was chosen (`PAGE_SIZE` in backend-core) */
export const PAGE_SIZE = 25

/** The API refuses pages outside this range; a mistyped address gets the first one. */
const parseAsPage = createParser({
  parse: (text) => {
    const page = Number(text)
    return Number.isInteger(page) && page >= 1 && page <= 100_000 ? page : null
  },
  serialize: String,
})
  .withDefault(1)
  .withOptions({ history: 'push' })

/** The page of a list, kept in the address. */
export const usePage = () => useQueryState('page', parseAsPage)

/** How many rows a page of a list can have; the API allows no more than the last. */
export const PAGE_SIZES = [10, 25, 50, 100, 200, 1000] as const
const parseAsSize = parseAsNumberLiteral(PAGE_SIZES).withOptions({ history: 'push' })

/** The page size chosen for a list, kept in the address. Undefined is the usual one. */
export function usePageSize() {
  const [size, setSize] = useQueryState('size', parseAsSize)
  const [, setPage] = usePage()
  return [
    size ?? undefined,
    (next: number) => {
      void setSize(PAGE_SIZES.find((one) => one === next && one !== PAGE_SIZE) ?? null)
      void setPage(null)
    },
  ] as const
}

/** For a filter by an entry of a managed list; an id that is not on it is ignored. */
export const parseAsIdOf = (items: { id: string }[]) =>
  parseAsStringLiteral(items.map((item) => item.id))

/** A whole calendar day (YYYY-MM-DD) in a plausible year. */
export const isDay = (text: string) => {
  if (!/^20\d\d-\d\d-\d\d$/.test(text)) return false
  const time = Date.parse(text)
  // 30 February is read as 2 March, so it must come back as it was
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(text)
}

export const parseAsDay = createParser({
  parse: (text) => (isDay(text) ? text : null),
  serialize: String,
})

/**
 * A list's filters and page, kept in the address (see CLAUDE.md, "Lists").
 * Any change of filter goes back to the first page.
 */
export function useFilters<T extends UseQueryStatesKeysMap>(parsers: T) {
  const [filters, setValues] = useQueryStates(parsers, { history: 'push' })
  const [page, setPage] = usePage()
  const [size] = usePageSize()
  const setFilters = (
    /** null clears them all */
    changes: { [K in keyof T]?: Values<T>[K] | null } | null,
    // Typing should not fill the browser's history
    options: { history: 'push' | 'replace' } = { history: 'push' },
  ) => {
    void setValues(changes as Parameters<typeof setValues>[0], options)
    void setPage(null, options)
  }
  const count = Object.values(filters).filter((value) => value !== null && value !== '').length
  return {
    filters,
    setFilters,
    page,
    /** What to ask the API for */
    paging: { page, size },
    setPage: (next: number, options?: { history: 'replace' }) => void setPage(next, options),
    /** How many filters are set */
    count,
    filtered: count > 0,
  }
}

/**
 * The open tab, kept in the address. Opening another drops the filters and page
 * of the one left, except the keys in `keep`, which all the tabs share.
 */
export function useTab<T extends string>(
  tabs: readonly [T, ...T[]],
  keep: readonly string[] = [],
) {
  const navigate = useNavigate()
  const [tab] = useQueryState('tab', parseAsStringLiteral(tabs))
  const setTab = (next: string) =>
    void navigate({
      to: '.',
      search: ((old: Record<string, unknown>) => ({
        ...Object.fromEntries(Object.entries(old).filter(([key]) => keep.includes(key))),
        tab: next === tabs[0] ? undefined : next,
      })) as never,
      resetScroll: false,
    })
  return [tab ?? tabs[0], setTab] as const
}
