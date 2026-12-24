import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
import {
  ACTION_GROUPS,
  type ActionGroup,
  auditQuery,
  auditUsersQuery,
} from '@/audit/api'
import { AuditTable } from '@/audit/audit-table'
import { requireAny } from '@/auth/access'
import { ClearFilters } from '@/components/clear-filters'
import { DateFilter } from '@/components/date-filter'
import { Filters } from '@/components/filters'
import { Pager } from '@/components/pager'
import { PrintButton, PrintHeading, usePrintableList } from '@/components/printable-list'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Card } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import { formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { parseAsDay, parseAsIdOf, useFilters } from '@/lib/use-filters'

export const Route = createFileRoute('/_app/admin/audit')({
  beforeLoad: ({ context }) => requireAny(context.user, 'audit.view'),
  loader: ({ context }) => context.queryClient.ensureQueryData(auditUsersQuery),
  component: AuditPage,
})

/** Who did what and when (FR-H1). */
function AuditPage() {
  const { t } = useTranslation()
  const { data: users } = useSuspenseQuery(auditUsersQuery)
  const { filters, setFilters, page, paging, setPage, count, filtered } = useFilters({
    group: parseAsStringLiteral(ACTION_GROUPS),
    user: parseAsIdOf(users),
    from: parseAsDay,
    to: parseAsDay,
  })
  const list = usePrintableList(paging, (asked) =>
    auditQuery({
      group: filters.group ?? undefined,
      actorId: filters.user ?? undefined,
      from: filters.from ?? undefined,
      to: filters.to ?? undefined,
      ...asked,
    }),
  )
  const { data, error } = list
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  // Platform staff first, then each charity's people under its name
  const charities = new Map(users.map(({ charity }) => [charity?.id, charity]))
  const places = [...charities]
    .sort(([a], [b]) => Number(!!a) - Number(!!b))
    .map(([id, charity]) => ({
      id: id ?? 'platform',
      label: charity ? localName(charity) : t('app.platform'),
      people: users.filter((user) => user.charity?.id === id),
    }))

  return (
    <>
      <PrintHeading
        list={list}
        title={t('nav.admin.audit')}
        filters={[
          [t('audit.columns.action'), filters.group && t(`audit.group.${filters.group}`)],
          [t('audit.columns.user'), users.find((user) => user.id === filters.user)?.fullName],
          [t('common.from'), filters.from && formatDay(filters.from)],
          [t('common.to'), filters.to && formatDay(filters.to)],
        ]}
      />
      <p className="print:hidden text-muted-foreground">{t('audit.intro')}</p>
      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b p-3 print:hidden sm:flex-row sm:flex-wrap sm:items-center">
          <Filters count={count}>
            <NativeSelect
              className="sm:w-56"
              aria-label={t('audit.columns.action')}
              value={filters.group ?? ''}
              onChange={(e) => setFilters({ group: (e.target.value || null) as ActionGroup | null })}
            >
              <option value="">{t('audit.anyChange')}</option>
              {ACTION_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {t(`audit.group.${group}`)}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              className="sm:w-56"
              aria-label={t('audit.columns.user')}
              value={filters.user ?? ''}
              onChange={(e) => setFilters({ user: e.target.value || null })}
            >
              <option value="">{t('audit.anyUser')}</option>
              {places.map(({ id, label, people }) => (
                <optgroup key={id} label={label}>
                  {people.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName}
                    </option>
                  ))}
                </optgroup>
              ))}
            </NativeSelect>
            <DateFilter
              label={t('common.from')}
              value={filters.from}
              onValueChange={(from) => setFilters({ from })}
            />
            <DateFilter
              label={t('common.to')}
              value={filters.to}
              onValueChange={(to) => setFilters({ to })}
            />
          </Filters>
          <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
          <div className="sm:ms-auto">
            <PrintButton list={list} />
          </div>
        </div>
        <AuditTable
          entries={data.items}
          unfolded={list.printing}
          empty={t(filtered ? 'audit.noMatch' : 'audit.empty')}
        />
        <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
      </Card>
    </>
  )
}
