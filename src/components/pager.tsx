import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { formatNumber } from '@/lib/format'
import { PAGE_SIZE, PAGE_SIZES, usePageSize } from '@/lib/use-filters'

/** For lists the API sends whole: the rows of one page. */
export const pageOf = <T,>(items: T[], page: number, size: number = PAGE_SIZE) =>
  items.slice((page - 1) * size, page * size)

/**
 * Page size, previous and next below a paged table; hidden while everything fits
 * on the shortest page.
 */
export function Pager({
  page,
  pageSize,
  total,
  onPage,
  sized = true,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (page: number, options?: { history: 'replace' }) => void
  /** Lets the user choose how long pages are; the list must then ask for that size */
  sized?: boolean
}) {
  const { t } = useTranslation()
  const [size = PAGE_SIZE, setSize] = usePageSize()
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
  const single = pages === 1 && page === 1
  if (single && (!sized || total <= PAGE_SIZES[0])) return null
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-3 text-muted-foreground print:hidden">
      <span aria-live="polite">
        {t('common.page', { page: formatNumber(page), pages: formatNumber(pages) })}
      </span>
      <div className="flex items-center gap-2">
        {sized && (
          <label className="me-2 flex items-center gap-2">
            {t('common.pageSize')}
            <NativeSelect
              className="h-8 w-22"
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
            >
              {PAGE_SIZES.map((one) => (
                <option key={one} value={one}>
                  {formatNumber(one)}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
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
