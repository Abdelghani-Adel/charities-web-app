import {
  hashKey,
  type QueryKey,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query'
import { LoaderCircle, Printer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useUser } from '@/auth/use-user'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Page, Paging } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { formatDateTime, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'

/** The longest page the API sends (`sizeParam` in backend-core) */
const LONGEST = 1000

/**
 * Loads one page of a list, and prints that page or every page. To print them
 * all, `data` holds every row the filters match until the print is over.
 */
export function usePrintableList<P extends Page<unknown>, K extends QueryKey>(
  { page, size }: Paging,
  /** The list with its filters, for the given page */
  query: (paging: Paging) => UseQueryOptions<P, Error, P, K>,
) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const options = query({ page, size })
  const { data, error, isPlaceholderData } = useQuery(options)
  const key = hashKey(options.queryKey)
  // What is being printed, and of which filters and page: a change of those ends it
  const [job, setJob] = useState<{ key: string; whole?: P } | null>(null)
  const [preparing, setPreparing] = useState(false)
  const latest = useRef(key)
  const asked = useRef(false)

  useEffect(() => {
    latest.current = key
    if (!asked.current || !job) return
    asked.current = false
    if (job.key === key) window.print()
  }, [job, key])
  useEffect(() => {
    const done = () => setJob(null)
    window.addEventListener('afterprint', done)
    return () => window.removeEventListener('afterprint', done)
  }, [])

  const start = (whole?: P) => {
    asked.current = true
    setJob({ key, whole })
  }
  const printAll = async () => {
    if (!data) return
    setPreparing(true)
    try {
      const items: unknown[] = []
      let last: P
      let next = 1
      do {
        last = await client.fetchQuery({
          ...query({ page: next++, size: LONGEST }),
          // Paper shows the list as it is now
          staleTime: 0,
          gcTime: 0,
        })
        items.push(...last.items)
      } while (last.items.length && items.length < last.total)
      // Unless the filters changed meanwhile
      if (latest.current === key) start({ ...last, items, pageSize: data.pageSize })
    } catch (failure) {
      toast.error(t(errorKey(failure)))
    } finally {
      setPreparing(false)
    }
  }

  const current = job?.key === key ? job : null
  return {
    data: current?.whole ?? data,
    error,
    /** The rows are still the previous filters' */
    isPlaceholderData,
    page,
    pages: data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1,
    printing: !!current,
    whole: !!current?.whole,
    preparing,
    printPage: () => start(),
    printAll,
  }
}
type PrintableList = ReturnType<typeof usePrintableList>

/** Prints the list; asks whether this page or all of them, when there are more. */
export function PrintButton({ list }: { list: PrintableList }) {
  const { t } = useTranslation()
  const { data, pages, preparing, isPlaceholderData } = list
  const button = (onClick?: () => void) => (
    <Button
      variant="outline"
      disabled={!data?.total || preparing || isPlaceholderData}
      onClick={onClick}
    >
      {preparing ? <LoaderCircle className="animate-spin" /> : <Printer />}
      {t(preparing ? 'print.preparing' : 'print.action')}
    </Button>
  )
  if (pages === 1 && list.page === 1) return button(list.printPage)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{button()}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 print:hidden">
        <DropdownMenuItem className="py-2" onSelect={list.printPage}>
          {t('print.page')}
        </DropdownMenuItem>
        <DropdownMenuItem className="py-2" onSelect={() => void list.printAll()}>
          {t('print.all', { pages: formatNumber(pages) })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** On paper only: what the list is, its filters in words, and who printed it. */
export function PrintHeading({
  list,
  title,
  filters,
}: {
  list: PrintableList
  title: string
  /** Each with its label; the ones without a value are not set. Left out when the list has none */
  filters?: (readonly [label: string, value: string | null | undefined | false])[]
}) {
  const { t } = useTranslation()
  const user = useUser()
  const set = filters?.filter(([, value]) => value)
  const { data, page, pages, whole } = list
  return (
    <header className="hidden flex-col gap-1 border-b-2 border-primary pb-3 print:mb-4 print:flex">
      <p className="text-xs text-muted-foreground">{t('app.name')}</p>
      <h2 className="text-xl font-bold">{title}</h2>
      {set && (
        <p className="text-xs">
          {set.length
            ? set.map(([label, value]) => `${label}: ${value}`).join(' · ')
            : t('print.unfiltered')}
        </p>
      )}
      <p className="text-xs">
        {t('print.total', { shown: formatNumber(data?.total ?? 0) })}
        {pages > 1 &&
          !whole &&
          ` · ${t('common.page', { page: formatNumber(page), pages: formatNumber(pages) })}`}
      </p>
      <p className="text-xs text-muted-foreground">
        {t('print.by', {
          name: user.fullName,
          place: user.charity ? localName(user.charity) : t('app.platform'),
          date: formatDateTime(new Date().toISOString()),
        })}
      </p>
    </header>
  )
}
