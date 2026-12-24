import { useIsFetching } from '@tanstack/react-query'
import { useRouterState } from '@tanstack/react-router'

/**
 * A moving line below the header while the next page, or the rows for a new filter
 * or page, are on their way. index.css pales the old rows by `data-updating`.
 * Not for what is refreshed in the background, nor for a wait too short to notice.
 */
export function Updating() {
  const opening = useRouterState({ select: (state) => state.isLoading })
  // Shown somewhere, and never loaded before
  const asking = useIsFetching({
    predicate: (query) => query.state.data === undefined && query.getObserversCount() > 0,
  })
  return (
    <div data-updating={asking > 0 || undefined} className="relative z-10 h-0 print:hidden">
      {(opening || asking > 0) && (
        <div
          data-testid="updating"
          aria-hidden
          // To and fro is the same in both directions, and the movement is measured from the left
          dir="ltr"
          className="h-0.75 animate-in overflow-hidden bg-primary/20 delay-200 duration-150 fade-in fill-mode-both"
        >
          <div className="h-full w-1/3 animate-[updating_0.8s_ease-in-out_infinite_alternate] bg-primary" />
        </div>
      )}
    </div>
  )
}
