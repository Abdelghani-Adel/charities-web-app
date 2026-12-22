import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pager } from '@/components/pager'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { cleanNationalId, readNationalId } from '@/lib/national-id'
import { listsQuery } from '@/lists/api'
import {
  INDIGENT_STATUSES,
  type IndigentFilters,
  type IndigentRow,
  indigentsQuery,
  type IndigentStatus,
} from './api'
import { FlagBadge, IndigentStatusBadge } from './badges'

const COLUMNS = ['fullName', 'nationalId', 'types', 'area', 'status'] as const

/** The shared list with its filters. The same for both sides of the app. */
export function IndigentsList({
  linkTo,
  actions,
  selection,
  unlisted,
}: {
  /** Where a name leads; plain text when left out */
  linkTo?: (id: string) => LinkProps
  /** Buttons beside the filters */
  actions?: ReactNode
  /** Adds checkboxes, for choosing people across pages and filters */
  selection?: {
    has: (id: string) => boolean
    onChange: (people: IndigentRow[], on: boolean) => void
  }
  /** Shown in place of an empty list when the search was a whole National ID */
  unlisted?: (nationalId: string) => ReactNode
}) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [filters, setFilters] = useState<IndigentFilters>({ q: '', page: 1 })
  // Search once typing pauses
  useEffect(() => {
    const timer = setTimeout(
      () => setFilters((f) => (f.q === text.trim() ? f : { ...f, q: text.trim(), page: 1 })),
      300,
    )
    return () => clearTimeout(timer)
  }, [text])
  const { data: lists } = useSuspenseQuery(listsQuery)
  const { data, error, isPlaceholderData } = useQuery(indigentsQuery(filters))
  const filtered = !!(
    filters.q ||
    filters.status ||
    filters.districtId ||
    filters.typeId ||
    filters.served
  )

  const searchedId = readNationalId(filters.q) && cleanNationalId(filters.q)

  return (
    <>
      <div className="flex flex-col gap-3 shell:flex-row shell:items-center shell:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap">
          <div className="relative w-full sm:max-w-105">
            <Search
              aria-hidden
              className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              className="ps-9"
              aria-label={t('indigents.search')}
              placeholder={t('indigents.search')}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <NativeSelect
            className="sm:w-44"
            aria-label={t('indigents.fields.status')}
            value={filters.status ?? ''}
            onChange={(e) =>
              setFilters({
                ...filters,
                status: (e.target.value || undefined) as IndigentStatus | undefined,
                page: 1,
              })
            }
          >
            <option value="">{t('indigents.anyStatus')}</option>
            {INDIGENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`indigents.status.${status}`)}
              </option>
            ))}
          </NativeSelect>
          {(
            [
              ['typeId', 'types', 'anyType', lists.indigentTypes],
              ['districtId', 'area', 'anyArea', lists.districts],
            ] as const
          ).map(([key, label, any, items]) => (
            <NativeSelect
              key={key}
              className="sm:w-40"
              aria-label={t(`indigents.fields.${label}`)}
              value={filters[key] ?? ''}
              onChange={(e) =>
                setFilters({ ...filters, [key]: e.target.value || undefined, page: 1 })
              }
            >
              <option value="">{t(`indigents.${any}`)}</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {localName(item)}
                </option>
              ))}
            </NativeSelect>
          ))}
          {selection && (
            <label className="flex h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={!!filters.served}
                onChange={(e) =>
                  setFilters({ ...filters, served: e.target.checked || undefined, page: 1 })
                }
              />
              {t('indigents.served')}
            </label>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {actions}
        </div>
      </div>
      {error ? (
        <ErrorPage error={error} reset={() => undefined} />
      ) : !data ? (
        <PendingPage />
      ) : unlisted && searchedId && !data.items.length && !isPlaceholderData ? (
        unlisted(searchedId)
      ) : (
        <Card className="gap-0 py-0">
          <p className="border-b px-6 py-3 text-muted-foreground" aria-live="polite">
            {t('indigents.total', { count: data.total, shown: formatNumber(data.total) })}
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                {selection && (
                  <TableHead className="w-0">
                    <input
                      type="checkbox"
                      className="block size-4 accent-primary"
                      aria-label={t('indigents.selectPage')}
                      disabled={!data.items.length}
                      checked={!!data.items.length && data.items.every((p) => selection.has(p.id))}
                      onChange={(e) => selection.onChange(data.items, e.target.checked)}
                    />
                  </TableHead>
                )}
                {COLUMNS.map((key) => (
                  <TableHead key={key}>{t(`indigents.fields.${key}`)}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((person) => (
                <TableRow key={person.id}>
                  {selection && (
                    <TableCell>
                      <input
                        id={`select-${person.id}`}
                        type="checkbox"
                        className="block size-4 accent-primary"
                        checked={selection.has(person.id)}
                        onChange={(e) => selection.onChange([person], e.target.checked)}
                      />
                    </TableCell>
                  )}
                  <TableCell className="font-semibold">
                    {linkTo ? (
                      <Link {...linkTo(person.id)} className="text-primary hover:underline">
                        {person.fullName}
                      </Link>
                    ) : (
                      <label htmlFor={`select-${person.id}`}>{person.fullName}</label>
                    )}
                  </TableCell>
                  <TableCell>
                    <bdi>{person.nationalId}</bdi>
                  </TableCell>
                  <TableCell>{person.types.map(localName).join(t('common.comma')) || '—'}</TableCell>
                  <TableCell>{person.district ? localName(person.district) : '—'}</TableCell>
                  <TableCell className="space-x-2">
                    <IndigentStatusBadge status={person.status} />
                    {person.isFlagged && <FlagBadge />}
                  </TableCell>
                </TableRow>
              ))}
              {!data.items.length && (
                <TableRow>
                  <TableCell
                    colSpan={COLUMNS.length + (selection ? 1 : 0)}
                    className="py-10 text-center whitespace-normal text-muted-foreground"
                  >
                    {t(filtered ? 'indigents.noMatch' : 'indigents.empty')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <Pager
            page={filters.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={(page) => setFilters({ ...filters, page })}
          />
        </Card>
      )}
    </>
  )
}
