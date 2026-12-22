import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { parseAsStringLiteral } from 'nuqs'
import { useTranslation } from 'react-i18next'
import {
  ACTION_GROUPS,
  type ActionGroup,
  type AuditEntry,
  auditQuery,
  auditUsersQuery,
} from '@/audit/api'
import { AuditChanges } from '@/audit/audit-changes'
import { requireAny } from '@/auth/access'
import { ClearFilters } from '@/components/clear-filters'
import { DateFilter } from '@/components/date-filter'
import { Pager } from '@/components/pager'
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
import { formatDateTime } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { parseAsDay, parseAsIdOf, useFilters } from '@/lib/use-filters'

export const Route = createFileRoute('/_app/admin/audit')({
  beforeLoad: ({ context }) => requireAny(context.user, 'audit.view'),
  loader: ({ context }) => context.queryClient.ensureQueryData(auditUsersQuery),
  component: AuditPage,
})

const COLUMNS = ['time', 'user', 'action', 'details'] as const

/** Who did what and when (FR-H1). */
function AuditPage() {
  const { t } = useTranslation()
  const { data: users } = useSuspenseQuery(auditUsersQuery)
  const { filters, setFilters, page, setPage, filtered } = useFilters({
    group: parseAsStringLiteral(ACTION_GROUPS),
    user: parseAsIdOf(users),
    from: parseAsDay,
    to: parseAsDay,
  })
  const { data, error } = useQuery(
    auditQuery({
      group: filters.group ?? undefined,
      actorId: filters.user ?? undefined,
      from: filters.from ?? undefined,
      to: filters.to ?? undefined,
      page,
    }),
  )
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
      <p className="text-muted-foreground">{t('audit.intro')}</p>
      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b p-3 sm:flex-row sm:flex-wrap sm:items-center">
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
          <ClearFilters shown={filtered} onClear={() => setFilters(null)} />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              {COLUMNS.map((key) => (
                <TableHead key={key}>{t(`audit.columns.${key}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((entry) => (
              <TableRow key={entry.id} className="*:align-top">
                <TableCell>{formatDateTime(entry.createdAt)}</TableCell>
                <TableCell>
                  <Who actor={entry.actor} />
                </TableCell>
                <TableCell>
                  <div className="max-w-60 min-w-40 whitespace-normal">
                    {t(`audit.action.${entry.action}`, { defaultValue: entry.action })}
                    <Subject subject={entry.subject} />
                  </div>
                </TableCell>
                <TableCell>
                  <div className="max-w-110 min-w-60 whitespace-normal">
                    <AuditChanges entry={entry} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!data.items.length && (
              <TableRow>
                <TableCell
                  colSpan={COLUMNS.length}
                  className="py-10 text-center whitespace-normal text-muted-foreground"
                >
                  {t(filtered ? 'audit.noMatch' : 'audit.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
      </Card>
    </>
  )
}

function Who({ actor }: { actor: AuditEntry['actor'] }) {
  const { t } = useTranslation()
  if (!actor) return t('audit.nobody')
  return (
    <>
      <span className="font-semibold">{actor.fullName}</span>
      <span className="block text-xs text-muted-foreground">
        {t(`audit.role.${actor.role}`)}
        {actor.charity && ` · ${localName(actor.charity)}`}
      </span>
    </>
  )
}

function Subject({ subject }: { subject: AuditEntry['subject'] }) {
  if (!subject) return null
  const name = localName(subject)
  if (!subject.indigentId) return <span className="block text-muted-foreground">{name}</span>
  return (
    <Link
      to="/admin/indigents/$indigentId"
      params={{ indigentId: subject.indigentId }}
      className="block font-semibold text-primary hover:underline"
    >
      {name}
    </Link>
  )
}
