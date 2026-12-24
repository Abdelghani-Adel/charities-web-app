import { cn } from 'cn'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { parseAsBoolean, parseAsStringLiteral, useQueryState } from 'nuqs'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Pager } from '@/components/pager'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatNumber } from '@/lib/format'
import { PAGE_SIZE, usePage } from '@/lib/use-filters'

/** How many rows a table opens with */
const TOP = 10

/** The order, page and length of a tab's table, kept in the address. "-money" is the highest first. */
export function useRows<K extends string>(keys: readonly K[], first: K | `-${K}`) {
  const sorts = keys.flatMap((key) => [key, `-${key}`] as const)
  const [sort, setSort] = useQueryState('sort', parseAsStringLiteral(sorts))
  const [all, setAll] = useQueryState('all', parseAsBoolean)
  const [page, setPage] = usePage()
  return {
    sort: (sort ?? first) as string,
    setSort: (key: string) => {
      void setSort(key as K)
      void setPage(null)
    },
    all: !!all,
    setAll: (next: boolean) => {
      void setAll(next || null)
      void setPage(null)
    },
    page: all ? page : 1,
    setPage: (next: number, options?: { history: 'replace' }) => void setPage(next, options),
  }
}
export type Rows = ReturnType<typeof useRows>

/** Orders and cuts rows the API sends whole, as it does for the paged ones. */
export function localRows<T extends object>(rows: T[], { sort, page }: Rows, whole: boolean) {
  const key = sort.replace('-', '') as keyof T
  const turn = sort.startsWith('-') ? -1 : 1
  const sorted = rows.toSorted((a, b) => (Number(a[key]) - Number(b[key])) * turn)
  return {
    total: rows.length,
    pageSize: PAGE_SIZE,
    items: whole ? sorted : sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  }
}

export interface Column<T> {
  key: string
  label: string
  cell: (row: T) => ReactNode
  /** Can be ordered by; the API knows the column by its key */
  sorts?: boolean
}

export function ReportTable<T>({
  columns,
  data,
  rows,
  whole,
  rowKey,
  empty,
}: {
  columns: Column<T>[]
  data: { total: number; pageSize: number; items: T[] }
  rows: Rows
  /** Every row, for paper */
  whole: boolean
  rowKey: (row: T) => string
  empty: string
}) {
  const { t } = useTranslation()
  const { sort, all } = rows
  const items = whole || all ? data.items : data.items.slice(0, TOP)
  return (
    <>
      <Table className="print:text-xs">
        <TableHeader>
          <TableRow>
            {columns.map(({ key, label, sorts }) => {
              const down = sort === `-${key}`
              const up = sort === key
              const Icon = down ? ArrowDown : up ? ArrowUp : ArrowUpDown
              return (
                <TableHead
                  key={key}
                  aria-sort={down ? 'descending' : up ? 'ascending' : undefined}
                >
                  {sorts ? (
                    <button
                      type="button"
                      className={cn(
                        'inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
                        (up || down) && 'text-foreground',
                      )}
                      onClick={() => rows.setSort(down ? key : `-${key}`)}
                    >
                      {label}
                      <Icon aria-hidden className="size-3.5 print:hidden" />
                    </button>
                  ) : (
                    label
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((row) => (
            <TableRow key={rowKey(row)}>
              {columns.map(({ key, cell }) => (
                <TableCell key={key}>{cell(row)}</TableCell>
              ))}
            </TableRow>
          ))}
          {!items.length && (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="py-10 text-center whitespace-normal text-muted-foreground"
              >
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {whole && data.total > items.length && (
        <p className="px-6 py-3 text-xs text-muted-foreground">
          {t('reports.cut', {
            shown: formatNumber(items.length),
            total: formatNumber(data.total),
          })}
        </p>
      )}
      {!whole && (
        <div className="print:hidden">
          {all && (
            <Pager
              page={rows.page}
              pageSize={data.pageSize}
              total={data.total}
              onPage={rows.setPage}
              sized={false}
            />
          )}
          {data.total > TOP && (
            <div className="border-t px-6 py-2 text-center">
              <Button variant="ghost" onClick={() => rows.setAll(!all)}>
                {all
                  ? t('reports.showLess')
                  : t('reports.showAll', { shown: formatNumber(data.total) })}
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
