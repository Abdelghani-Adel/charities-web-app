import { useLocation, useNavigate } from '@tanstack/react-router'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** What was typed in the search box of a list of people */
    search?: string
  }
}

/**
 * Search text that may be a person's name, National ID or phone, which never
 * go in the address. The history entry keeps it, for going back and reloading.
 */
export function usePrivateSearch() {
  const navigate = useNavigate()
  const search = useLocation({ select: (l) => l.state.search }) ?? ''
  const setSearch = (next: string) =>
    void navigate({
      to: '.',
      search: true,
      state: (state) => ({ ...state, search: next || undefined }),
      replace: true,
      resetScroll: false,
    })
  return [search, setSearch] as const
}
