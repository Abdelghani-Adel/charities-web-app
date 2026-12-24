import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'

/** For lists the API sends whole: the rows of one page. */
export const PAGE_SIZE = 25
export const pageOf = <T,>(items: T[], page: number) =>
  items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

/** Previous and next below a paged table; hidden while everything fits on one page. */
export function Pager({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (page: number, options?: { history: 'replace' }) => void
}) {
  const { t } = useTranslation()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const queryClient = useQueryClient()
  const fetching = useIsFetching()
  // An old link may ask for a page that is no longer there. The total can still be the previous
  // filters' until the list has loaded, and a load starts only after this effect
  useEffect(() => {
    if (page <= pages || fetching) return
    const timer = setTimeout(() => {
      if (!queryClient.isFetching()) onPage(pages, { history: 'replace' })
    })
    return () => clearTimeout(timer)
  })
  if (pages === 1 && page === 1) return null
  /** To the top of the list, with the focus, which a button that goes grey would lose */
  const go = (button: HTMLElement, next: number) => {
    const list = button.closest<HTMLElement>('[data-slot=card]')
    onPage(next)
    if (!list) return
    list.tabIndex = -1
    list.style.outline = 'none'
    list.focus({ preventScroll: true })
    list.scrollIntoView({ block: 'start' })
  }
  return (
    <div className="flex items-center justify-between gap-3 border-t px-6 py-3 text-muted-foreground print:hidden">
      <span aria-live="polite">
        {t('common.page', { page: formatNumber(page), pages: formatNumber(pages) })}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t('common.previousPage')}
          disabled={page <= 1}
          onClick={(e) => go(e.currentTarget, Math.min(page - 1, pages))}
        >
          <ChevronLeft className="rtl:rotate-180" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t('common.nextPage')}
          disabled={page >= pages}
          onClick={(e) => go(e.currentTarget, page + 1)}
        >
          <ChevronRight className="rtl:rotate-180" />
        </Button>
      </div>
    </div>
  )
}
