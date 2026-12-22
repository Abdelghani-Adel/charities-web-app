import { ChevronLeft, ChevronRight } from 'lucide-react'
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
  onPage: (page: number) => void
}) {
  const { t } = useTranslation()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages === 1 && page === 1) return null
  return (
    <div className="flex items-center justify-between gap-3 border-t px-6 py-3 text-muted-foreground">
      <span>
        {t('common.page', { page: formatNumber(page), pages: formatNumber(pages) })}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t('common.previousPage')}
          disabled={page <= 1}
          onClick={() => onPage(Math.min(page - 1, pages))}
        >
          <ChevronLeft className="rtl:rotate-180" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t('common.nextPage')}
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight className="rtl:rotate-180" />
        </Button>
      </div>
    </div>
  )
}
