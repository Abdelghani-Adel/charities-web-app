import { useQuery } from '@tanstack/react-query'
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
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { usePage, usePageSize } from '@/lib/use-filters'
import { contributionsQuery } from './api'
import { CancelContributionButton } from './case-actions'

const COLUMNS = ['contributionDate', 'source', 'amount', 'recordedBy', 'notes'] as const

/** What was given to a case, those cancelled as mistakes too. */
export function ContributionsTable({ caseId, running }: { caseId: string; running: boolean }) {
  const { t } = useTranslation()
  const user = useUser()
  const [page, setPage] = usePage()
  const [size] = usePageSize()
  const { data, error } = useQuery(contributionsQuery(caseId, { page, size }))
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />
  return (
    <Card className="gap-0 py-0">
      <h2 className="border-b px-6 py-4 text-base font-semibold">
        {t('fundraising.contributions')}
      </h2>
      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map((key) => (
              <TableHead key={key}>{t(`fundraising.fields.${key}`)}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.items.map((one) => (
            <TableRow key={one.id} className="*:align-top">
              <TableCell>{formatDay(one.contributionDate)}</TableCell>
              <TableCell className="whitespace-normal">
                {one.charity
                  ? `${localName(one.charity)}${one.charity.id === user.charity?.id ? ` (${t('aid.yours')})` : ''}`
                  : one.sourceName
                    ? t('fundraising.donorNamed', { name: one.sourceName })
                    : t('fundraising.donor')}
              </TableCell>
              <TableCell>
                <span
                  className={
                    one.cancelledAt ? 'text-muted-foreground line-through' : 'font-semibold'
                  }
                >
                  {t('common.egp', { amount: formatNumber(one.amount) })}
                </span>
              </TableCell>
              <TableCell>
                {one.recordedBy}
                <span className={one.recordedBy ? 'block text-xs text-muted-foreground' : ''}>
                  {one.recordedByCharity
                    ? localName(one.recordedByCharity)
                    : t('fundraising.administration')}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex max-w-80 flex-col items-start gap-1 break-words whitespace-normal">
                  {one.notes}
                  {one.cancelledAt ? (
                    <>
                      <Badge variant="neutral">{t('fundraising.cancel.badge')}</Badge>
                      {one.cancelReason && (
                        <span className="text-xs text-muted-foreground">{one.cancelReason}</span>
                      )}
                    </>
                  ) : (
                    one.own &&
                    running && <CancelContributionButton caseId={caseId} contribution={one} />
                  )}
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
                {t('fundraising.noContributions')}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <Pager
        page={page}
        pageSize={data.pageSize}
        total={data.total}
        onPage={(next, options) => void setPage(next, options)}
      />
    </Card>
  )
}
