import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useUser } from '@/auth/use-user'
import { Pager } from '@/components/pager'
import { ErrorPage, PendingPage } from '@/components/status-page'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDay } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { listsQuery } from '@/lists/api'
import { AidNotes, AidValue, CategoryFilter, VisibilityBadge } from './aid-parts'
import { aidHistoryQuery } from './api'

const COLUMNS = ['date', 'category', 'value', 'charity', 'visibility', 'notes'] as const

/** The aid a person received, as far as the user may see it. */
export function AidHistory({ indigentId }: { indigentId: string }) {
  const { t } = useTranslation()
  const { charity } = useUser()
  const [filters, setFilters] = useState<{ categoryId?: string; page: number }>({ page: 1 })
  const { data: lists } = useSuspenseQuery(listsQuery)
  const { data, error } = useQuery(aidHistoryQuery(indigentId, filters))
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-3 border-b px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">{t('aid.history.title')}</h2>
          {charity && <p className="text-xs text-muted-foreground">{t('aid.history.scope')}</p>}
        </div>
        <CategoryFilter
          categories={lists.aidCategories}
          value={filters.categoryId}
          onValueChange={(categoryId) => setFilters({ categoryId, page: 1 })}
        />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map((key) => (
              <TableHead key={key}>{t(`aid.fields.${key}`)}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.items.map((aid) => (
            <TableRow key={aid.id}>
              <TableCell>{formatDay(aid.aidDate)}</TableCell>
              <TableCell>
                <Badge variant="primary">{localName(aid.category)}</Badge>
              </TableCell>
              <TableCell>
                <AidValue aid={aid} />
              </TableCell>
              <TableCell>
                {localName(aid.charity)}
                {aid.charity.id === charity?.id && ` (${t('aid.yours')})`}
              </TableCell>
              <TableCell>
                <VisibilityBadge visibility={aid.visibility} />
              </TableCell>
              <TableCell>
                <AidNotes aid={aid} />
              </TableCell>
            </TableRow>
          ))}
          {!data.items.length && (
            <TableRow>
              <TableCell
                colSpan={COLUMNS.length}
                className="py-8 text-center whitespace-normal text-muted-foreground"
              >
                {t(filters.categoryId ? 'aid.noMatch' : 'aid.history.empty')}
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
  )
}
