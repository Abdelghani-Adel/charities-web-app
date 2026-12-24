import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { parseAsBoolean, parseAsStringLiteral } from 'nuqs'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ClearFilters } from '@/components/clear-filters'
import { Filters } from '@/components/filters'
import { Pager } from '@/components/pager'
import { PrintButton, PrintHeading, usePrintableList } from '@/components/printable-list'
import { SearchBox } from '@/components/search-box'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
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
import { localName, type Named } from '@/lib/local-name'
import { cleanNationalId, readNationalId } from '@/lib/national-id'
import { parseAsIdOf, useFilters } from '@/lib/use-filters'
import { usePrivateSearch } from '@/lib/use-private-search'
import { listsQuery } from '@/lists/api'
import {
  INDIGENT_STATUSES,
  type IndigentFilters,
  type IndigentRow,
  indigentsQuery,
  type IndigentStatus,
} from './api'
import { FlagBadge, IndigentStatusBadge } from './badges'
import { PersonName } from './person-name'

const COLUMNS = ['fullName', 'nationalId', 'types', 'area', 'status'] as const

/** The shared list with its filters. The same for both sides of the app. */
export function IndigentsList({
  linkTo,
  actions,
  selection,
  forMatching,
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
    /** Marks who is on this distribution already; they cannot be chosen again */
    distributionId?: string
  }
  /** Beside the total, for acting on everyone the filters match */
  forMatching?: (filters: Omit<IndigentFilters, 'page'>) => ReactNode
  /** Shown in place of an empty list when the search was a whole National ID */
  unlisted?: (nationalId: string) => ReactNode
}) {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  const { filters, setFilters, page, paging, setPage, count, filtered } = useFilters({
    status: parseAsStringLiteral(INDIGENT_STATUSES),
    type: parseAsIdOf(lists.indigentTypes),
    area: parseAsIdOf(lists.districts),
    flagged: parseAsBoolean,
    served: parseAsBoolean,
  })
  const [q, setQ] = usePrivateSearch()
  const wanted = {
    q,
    status: filters.status ?? undefined,
    typeId: filters.type ?? undefined,
    districtId: filters.area ?? undefined,
    flagged: filters.flagged || undefined,
    served: (selection && filters.served) ?? undefined,
  }
  const list = usePrintableList(paging, (asked) =>
    indigentsQuery({ ...wanted, distributionId: selection?.distributionId, ...asked }),
  )
  const { data, error, isPlaceholderData } = list
  const free = data?.items.filter((person) => !person.listed) ?? []

  const searchedId = readNationalId(q) && cleanNationalId(q)

  const nameIn = (items: (Named & { id: string })[], id: string | null) => {
    const item = items.find((one) => one.id === id)
    return item && localName(item)
  }

  return (
    <>
      {!selection && (
        <PrintHeading
          list={list}
          title={t('nav.admin.indigents')}
          filters={[
            [t('print.search'), q],
            [
              t('indigents.fields.status'),
              filters.status && t(`indigents.status.${filters.status}`),
            ],
            [t('indigents.fields.types'), nameIn(lists.indigentTypes, filters.type)],
            [t('indigents.fields.area'), nameIn(lists.districts, filters.area)],
            [t('indigents.onlyFlagged'), filters.flagged && t('common.yes')],
          ]}
        />
      )}
      <div className="flex flex-col gap-3 print:hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox
            label={t('indigents.search')}
            value={q}
            onSearch={(text) => {
              setQ(text)
              if (page > 1) setPage(1)
            }}
          />
          {(actions || !selection) && (
            <div className="flex shrink-0 flex-wrap gap-2">
              {!selection && <PrintButton list={list} />}
              {actions}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Filters count={count}>
            <NativeSelect
              className="sm:w-44"
              aria-label={t('indigents.fields.status')}
              value={filters.status ?? ''}
              onChange={(e) =>
                setFilters({ status: (e.target.value || null) as IndigentStatus | null })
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
                ['type', 'types', 'anyType', lists.indigentTypes],
                ['area', 'area', 'anyArea', lists.districts],
              ] as const
            ).map(([key, label, any, items]) => (
              <NativeSelect
                key={key}
                className="sm:w-40"
                aria-label={t(`indigents.fields.${label}`)}
                value={filters[key] ?? ''}
                onChange={(e) => setFilters({ [key]: e.target.value || null })}
              >
                <option value="">{t(`indigents.${any}`)}</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {localName(item)}
                  </option>
                ))}
              </NativeSelect>
            ))}
            <label className="flex h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={!!filters.flagged}
                onChange={(e) => setFilters({ flagged: e.target.checked || null })}
              />
              {t('indigents.onlyFlagged')}
            </label>
            {selection && (
              <label className="flex h-10 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={!!filters.served}
                  onChange={(e) => setFilters({ served: e.target.checked || null })}
                />
                {t('indigents.served')}
              </label>
            )}
          </Filters>
          <ClearFilters
            shown={filtered || !!q}
            onClear={() => {
              setQ('')
              setFilters(null)
            }}
          />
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-6 py-3 text-muted-foreground print:hidden">
            <p aria-live="polite">
              {t('indigents.total', { count: data.total, shown: formatNumber(data.total) })}
            </p>
            {/* Never for a total that is still the previous filters' */}
            {!!data.total && !isPlaceholderData && forMatching?.(wanted)}
          </div>
          <Table className="print:text-xs">
            <TableHeader>
              <TableRow>
                {selection && (
                  <TableHead className="w-0">
                    <input
                      type="checkbox"
                      className="block size-4 accent-primary"
                      aria-label={t('indigents.selectPage')}
                      disabled={!free.length}
                      checked={!!free.length && free.every((p) => selection.has(p.id))}
                      onChange={(e) => selection.onChange(free, e.target.checked)}
                    />
                  </TableHead>
                )}
                {COLUMNS.map((key) => (
                  <TableHead key={key} className={key === 'fullName' ? undefined : 'max-sm:hidden'}>
                    {t(`indigents.fields.${key}`)}
                  </TableHead>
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
                        disabled={person.listed}
                        checked={person.listed || selection.has(person.id)}
                        onChange={(e) => selection.onChange([person], e.target.checked)}
                      />
                    </TableCell>
                  )}
                  <TableCell className="font-semibold max-sm:whitespace-normal">
                    {linkTo ? (
                      <Link
                        {...linkTo(person.id)}
                        viewTransition
                        className="text-primary hover:underline"
                      >
                        <PersonName person={person} />
                      </Link>
                    ) : (
                      <label htmlFor={`select-${person.id}`}>{person.fullName}</label>
                    )}
                    {person.listed && (
                      <Badge variant="neutral" className="ms-2">
                        {t('distributions.pick.listed')}
                      </Badge>
                    )}
                    {/* The other columns do not fit a phone, and a warning must not be off screen */}
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal text-muted-foreground sm:hidden">
                      <bdi>{person.nationalId}</bdi>
                      {person.district && <span>{localName(person.district)}</span>}
                      {person.status !== 'active' && <IndigentStatusBadge status={person.status} />}
                      {person.isFlagged && <FlagBadge />}
                    </div>
                  </TableCell>
                  <TableCell className="max-sm:hidden">
                    <bdi>{person.nationalId}</bdi>
                  </TableCell>
                  <TableCell className="max-sm:hidden">
                    {person.types.map(localName).join(t('common.comma')) || '—'}
                  </TableCell>
                  <TableCell className="max-sm:hidden">
                    {person.district ? localName(person.district) : '—'}
                  </TableCell>
                  <TableCell className="space-x-2 max-sm:hidden">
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
                    {t(filtered || q ? 'indigents.noMatch' : 'indigents.empty')}
                    {q && !searchedId && (
                      <span className="mt-1 block">{t('indigents.noMatchHint')}</span>
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <Pager
            page={page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={setPage}
          />
        </Card>
      )}
    </>
  )
}
