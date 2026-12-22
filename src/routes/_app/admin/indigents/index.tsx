import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { FileSpreadsheet, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { Pager } from '@/components/pager'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Button } from '@/components/ui/button'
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
import {
  INDIGENT_STATUSES,
  type IndigentFilters,
  indigentsQuery,
  type IndigentStatus,
} from '@/indigents/api'
import { FlagBadge, IndigentStatusBadge } from '@/indigents/badges'
import { formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/admin/indigents/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: IndigentsPage,
})

const COLUMNS = ['fullName', 'nationalId', 'types', 'area', 'status'] as const

function IndigentsPage() {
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
  const { data, error } = useQuery(indigentsQuery(filters))
  const filtered = !!(filters.q || filters.status || filters.districtId || filters.typeId)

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
        </div>
        <div className="flex flex-wrap gap-2">
          <Can permission="indigents.import">
            <Button variant="outline" asChild>
              <Link to="/admin/indigents/import">
                <FileSpreadsheet />
                {t('indigents.import')}
              </Link>
            </Button>
          </Can>
          <Can permission="indigents.review">
            <Button asChild>
              <Link to="/admin/indigents/new">
                <Plus />
                {t('indigents.add')}
              </Link>
            </Button>
          </Can>
        </div>
      </div>
      {error ? (
        <ErrorPage error={error} reset={() => undefined} />
      ) : !data ? (
        <PendingPage />
      ) : (
        <Card className="gap-0 py-0">
          <p className="border-b px-6 py-3 text-muted-foreground" aria-live="polite">
            {t('indigents.total', { count: data.total, shown: formatNumber(data.total) })}
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                {COLUMNS.map((key) => (
                  <TableHead key={key}>{t(`indigents.fields.${key}`)}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((person) => (
                <TableRow key={person.id}>
                  <TableCell>
                    <Link
                      to="/admin/indigents/$indigentId"
                      params={{ indigentId: person.id }}
                      className="font-semibold text-primary hover:underline"
                    >
                      {person.fullName}
                    </Link>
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
                    colSpan={COLUMNS.length}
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
