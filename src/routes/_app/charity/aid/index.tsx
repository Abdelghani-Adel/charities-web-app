import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
import { AidActions } from '@/aid/aid-actions'
import { AidNotes, AidValue, CategoryFilter, VisibilityBadge } from '@/aid/aid-parts'
import {
  AID_STATUSES,
  type AidStatus,
  givenAidQuery,
  VISIBILITIES,
  type Visibility,
} from '@/aid/api'
import { RecordAidButton } from '@/aid/record-aid-button'
import { today } from '@/aid/schemas'
import { ClearFilters } from '@/components/clear-filters'
import { Filters } from '@/components/filters'
import { Pager } from '@/components/pager'
import { PrintButton, PrintHeading, usePrintableList } from '@/components/printable-list'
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
import { formatDay, formatMonth, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { parseAsIdOf, useFilters } from '@/lib/use-filters'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/charity/aid/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: AidPage,
})

const COLUMNS = ['date', 'person', 'category', 'value', 'visibility', 'by', 'notes', 'actions'] as const

/** This month and the eleven before it, as YYYY-MM */
function recentMonths() {
  const [year, month] = today().split('-').map(Number)
  return Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(year, month - 1 - i, 1)).toISOString().slice(0, 7),
  )
}

/** The aid the user's own charity gave. */
function AidPage() {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  const months = recentMonths()
  const { filters, setFilters, page, paging, setPage, count, filtered } = useFilters({
    month: parseAsStringLiteral(months),
    category: parseAsIdOf(lists.aidCategories),
    visibility: parseAsStringLiteral(VISIBILITIES),
    status: parseAsStringLiteral(AID_STATUSES),
  })
  const list = usePrintableList(paging, (asked) =>
    givenAidQuery({
      month: filters.month ?? undefined,
      categoryId: filters.category ?? undefined,
      visibility: filters.visibility ?? undefined,
      status: filters.status ?? undefined,
      ...asked,
    }),
  )
  const { data, error } = list
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  const category = lists.aidCategories.find((one) => one.id === filters.category)

  return (
    <>
      <PrintHeading
        list={list}
        title={t('nav.charity.aid')}
        filters={[
          [t('aid.month'), filters.month && formatMonth(filters.month)],
          [t('aid.fields.category'), category && localName(category)],
          [
            t('aid.fields.visibility'),
            filters.visibility && t(`aid.visibility.${filters.visibility}`),
          ],
          [t('aid.status.label'), filters.status && t(`aid.status.${filters.status}`)],
        ]}
      />
      <div className="flex flex-col gap-3 print:hidden shell:flex-row shell:items-start shell:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Filters count={count}>
            <NativeSelect
              className="sm:w-44"
              aria-label={t('aid.month')}
              value={filters.month ?? ''}
              onChange={(e) => setFilters({ month: e.target.value || null })}
            >
              <option value="">{t('aid.anyMonth')}</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {formatMonth(month)}
                </option>
              ))}
            </NativeSelect>
            <CategoryFilter
              categories={lists.aidCategories}
              value={filters.category}
              onValueChange={(category) => setFilters({ category })}
            />
            <NativeSelect
              className="sm:w-44"
              aria-label={t('aid.fields.visibility')}
              value={filters.visibility ?? ''}
              onChange={(e) =>
                setFilters({ visibility: (e.target.value || null) as Visibility | null })
              }
            >
              <option value="">{t('aid.anyVisibility')}</option>
              {VISIBILITIES.map((visibility) => (
                <option key={visibility} value={visibility}>
                  {t(`aid.visibility.${visibility}`)}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              className="sm:w-44"
              aria-label={t('aid.status.label')}
              value={filters.status ?? ''}
              onChange={(e) => setFilters({ status: (e.target.value || null) as AidStatus | null })}
            >
              <option value="">{t('aid.status.any')}</option>
              {AID_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(`aid.status.${status}`)}
                </option>
              ))}
            </NativeSelect>
          </Filters>
          <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        </div>
        <div className="shrink-0 flex flex-wrap gap-2">
          <PrintButton list={list} />
          <RecordAidButton />
        </div>
      </div>
      <Card className="gap-0 py-0">
        <p className="border-b px-6 py-3 text-muted-foreground" aria-live="polite">
          {t('aid.total', { count: data.total, shown: formatNumber(data.total) })}
          {!!data.money &&
            ` · ${t('aid.money', { amount: t('common.egp', { amount: formatNumber(data.money) }) })}`}
          {!!data.cancelled &&
            ` · ${t('aid.status.count', { count: data.cancelled, shown: formatNumber(data.cancelled) })}`}
        </p>
        <Table className="print:text-xs">
          {/* On phones each row is stacked, so that nothing is off screen */}
          <TableHeader className="max-sm:hidden">
            <TableRow>
              {COLUMNS.map((key) => (
                <TableHead key={key} className={key === 'actions' ? 'print:hidden' : undefined}>{t(`aid.fields.${key}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((aid) => (
              <TableRow
                key={aid.id}
                className="max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-3 max-sm:gap-y-2 max-sm:px-6 max-sm:py-4 max-sm:*:p-0!"
              >
                <TableCell>{formatDay(aid.aidDate)}</TableCell>
                <TableCell className="max-sm:order-first max-sm:w-full max-sm:whitespace-normal">
                  <Link
                    to="/charity/indigents/$indigentId"
                    params={{ indigentId: aid.indigent.id }}
                    className="font-semibold text-primary hover:underline"
                  >
                    {aid.indigent.fullName}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant="primary">{localName(aid.category)}</Badge>
                </TableCell>
                <TableCell>
                  <AidValue aid={aid} />
                </TableCell>
                <TableCell>
                  <VisibilityBadge visibility={aid.visibility} />
                </TableCell>
                <TableCell className="max-sm:text-muted-foreground">{aid.recordedBy}</TableCell>
                <TableCell className="max-sm:w-full max-sm:has-[>div:empty]:hidden">
                  <AidNotes aid={aid} />
                </TableCell>
                <TableCell className="max-sm:w-full max-sm:empty:hidden print:hidden">
                  <AidActions aid={aid} name={aid.indigent.fullName} />
                </TableCell>
              </TableRow>
            ))}
            {!data.items.length && (
              <TableRow>
                <TableCell
                  colSpan={COLUMNS.length}
                  className="py-10 text-center whitespace-normal text-muted-foreground"
                >
                  {t(filtered ? 'aid.noMatch' : 'aid.empty')}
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
    </>
  )
}
