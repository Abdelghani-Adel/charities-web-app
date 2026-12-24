import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { parseAsBoolean, parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
import { areaOf } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { ClearFilters } from '@/components/clear-filters'
import { Pager } from '@/components/pager'
import { PrintButton, PrintHeading, usePrintableList } from '@/components/printable-list'
import { StatusFilter } from '@/components/status-filter'
import { ErrorPage, PendingPage } from '@/components/status-page'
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
import { formatDate, formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useFilters, usePage, usePageSize } from '@/lib/use-filters'
import {
  CASE_STATUSES,
  CASE_TYPES,
  casesQuery,
  type CaseType,
  type FundraisingCase,
} from './api'
import { caseMorph, CaseProgress, CaseStatusBadge, CaseTypeIcon, DeadlineBadge } from './case-parts'

const STATUSES = ['all', ...CASE_STATUSES] as const

/** Every charity's cases: a table for admins, cards for charities. */
export function CasesList() {
  const { t } = useTranslation()
  const { charity } = useUser()
  // Charities come here for the ones they can still help
  const initial = charity ? 'open' : 'all'
  const { filters, setFilters, page, paging, setPage } = useFilters({
    status: parseAsStringLiteral(STATUSES).withDefault(initial),
    type: parseAsStringLiteral(CASE_TYPES),
    mine: parseAsBoolean.withDefault(false),
  })
  const { status, type } = filters
  // An admin has no charity, whatever the address says
  const mine = filters.mine && !!charity
  const list = usePrintableList(paging, (asked) =>
    casesQuery({
      from: mine ? 'own' : undefined,
      status: status === 'all' ? undefined : status,
      type: type ?? undefined,
      ...asked,
    }),
  )
  const { data, error } = list
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  const filtered = status !== initial || type !== null || mine
  const empty = t(filtered || !charity ? 'fundraising.noMatch' : 'fundraising.empty')
  const pager = <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />

  return (
    <>
      <PrintHeading
        list={list}
        title={t('nav.admin.fundraising')}
        filters={[
          [
            t('fundraising.fields.status'),
            status !== 'all' && t(`fundraising.status.${status}`),
          ],
          [t('fundraising.fields.charity'), mine && t('fundraising.mine')],
          [t('fundraising.fields.caseType'), type && t(`fundraising.type.${type}`)],
        ]}
      />
      <Card className="flex flex-col gap-3 p-3 print:hidden shell:flex-row shell:items-center">
        <StatusFilter
          statuses={CASE_STATUSES}
          counts={data.counts}
          label={(one) => t(`fundraising.status.${one}`)}
          value={status}
          onValueChange={(one) => setFilters({ status: one })}
        />
        <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        {charity && (
          <NativeSelect
            className="sm:w-44"
            aria-label={t('fundraising.fields.charity')}
            value={mine ? 'mine' : ''}
            onChange={(e) => setFilters({ mine: e.target.value === 'mine' || null })}
          >
            <option value="">{t('fundraising.anyCharity')}</option>
            <option value="mine">{t('fundraising.mine')}</option>
          </NativeSelect>
        )}
        <NativeSelect
          className="sm:w-44"
          aria-label={t('fundraising.fields.caseType')}
          value={type ?? ''}
          onChange={(e) => setFilters({ type: (e.target.value || null) as CaseType | null })}
        >
          <option value="">{t('fundraising.anyType')}</option>
          {CASE_TYPES.map((one) => (
            <option key={one} value={one}>
              {t(`fundraising.type.${one}`)}
            </option>
          ))}
        </NativeSelect>
        <PrintButton list={list} />
      </Card>
      {/* Paper has room for more of them in a table */}
      {charity && !list.printing ? (
        <>
          <CaseCards items={data.items} empty={empty} />
          {pager}
        </>
      ) : (
        <Card className="gap-0 py-0">
          <CasesTable items={data.items} empty={empty} />
          {pager}
        </Card>
      )}
    </>
  )
}

/** One person's cases, in their file. */
export function PersonCases({ indigentId }: { indigentId: string }) {
  const { t } = useTranslation()
  const [page, setPage] = usePage()
  const [size] = usePageSize()
  const { data, error } = useQuery(casesQuery({ indigentId, page, size }))
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  return (
    <>
      <CaseCards items={data.items} empty={t('fundraising.emptyPerson')} />
      <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={(next, options) => void setPage(next, options)} />
    </>
  )
}

function CaseLink({ item, className }: { item: FundraisingCase; className?: string }) {
  const area = areaOf(useUser())
  return (
    <Link
      to={`/${area}/fundraising/$caseId`}
      params={{ caseId: item.id }}
      viewTransition
      className={`font-semibold text-primary hover:underline ${className ?? ''}`}
    >
      {item.title}
    </Link>
  )
}

function CaseCards({ items, empty }: { items: FundraisingCase[]; empty: string }) {
  const { t } = useTranslation()
  if (!items.length)
    return <Card className="px-6 py-10 text-center text-muted-foreground">{empty}</Card>
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <li key={item.id} className="group">
          <Card style={caseMorph(item.id)} className="relative h-full justify-between gap-5 px-5 transition-[translate,border-color,box-shadow] duration-150 ease-out group-hover:border-primary/40 group-hover:shadow-md motion-safe:group-hover:-translate-y-0.5">
            <div className="flex items-start gap-3">
              <CaseTypeIcon type={item.caseType} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                {/* Stretched over the card */}
                <CaseLink item={item} className="text-base break-words after:absolute after:inset-0" />
                <span className="text-xs text-muted-foreground">
                  {item.indigent.fullName} · {localName(item.charity)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t(`fundraising.type.${item.caseType}`)}
                  {item.deadline &&
                    ` · ${t('fundraising.until', { date: formatDay(item.deadline) })}`}
                </span>
                <span className="mt-1 flex flex-wrap gap-2">
                  <CaseStatusBadge status={item.status} />
                  <DeadlineBadge item={item} />
                </span>
              </div>
            </div>
            <CaseProgress item={item} />
          </Card>
        </li>
      ))}
    </ul>
  )
}

const COLUMNS = ['title', 'indigent', 'charity', 'progress', 'status', 'createdAt'] as const

function CasesTable({ items, empty }: { items: FundraisingCase[]; empty: string }) {
  const { t } = useTranslation()
  const area = areaOf(useUser())
  return (
    <Table className="print:text-xs">
      <TableHeader>
        <TableRow>
          {COLUMNS.map((key) => (
            <TableHead key={key}>{t(`fundraising.fields.${key}`)}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="min-w-40 whitespace-normal">
              <CaseLink item={item} />
              <span className="block text-xs text-muted-foreground">
                {t(`fundraising.type.${item.caseType}`)}
              </span>
            </TableCell>
            <TableCell>
              <Link
                to={`/${area}/indigents/$indigentId`}
                params={{ indigentId: item.indigent.id }}
                className="text-primary hover:underline"
              >
                {item.indigent.fullName}
              </Link>
            </TableCell>
            <TableCell>{localName(item.charity)}</TableCell>
            <TableCell className="min-w-64 print:min-w-40">
              <CaseProgress item={item} />
            </TableCell>
            <TableCell>
              <div className="flex flex-col items-start gap-1">
                <CaseStatusBadge status={item.status} />
                <DeadlineBadge item={item} />
              </div>
            </TableCell>
            <TableCell>{formatDate(item.createdAt)}</TableCell>
          </TableRow>
        ))}
        {!items.length && (
          <TableRow>
            <TableCell
              colSpan={COLUMNS.length}
              className="py-10 text-center whitespace-normal text-muted-foreground"
            >
              {empty}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
