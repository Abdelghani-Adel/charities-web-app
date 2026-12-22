import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { AidRequest, AidSide } from '@/indigents/api'
import { ChangeTable, ReasonCard } from '@/indigents/change-table'
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { AidNotes, AidValue, SimilarAid, VisibilityBadge } from './aid-parts'

/** A request to correct or cancel older aid: the record, what would change, and why (FR-D6). */
export function AidRequestDetails({ request }: { request: AidRequest }) {
  const { t } = useTranslation()
  const { aid, similar, type } = request
  return (
    <>
      {!!similar.length && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertDescription className="min-w-0">
            {t('aid.request.similar')}
            <SimilarAid aid={similar} ownCharityId={undefined} />
          </AlertDescription>
        </Alert>
      )}
      <Card className="gap-0 pb-0">
        <CardHeader className="pb-3">
          <CardTitle>{t(`aid.request.record.${type}`)}</CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              {['date', 'category', 'value', 'visibility', 'notes'].map((key) => (
                <TableHead key={key}>{t(`aid.fields.${key}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>{formatDay(aid.aidDate)}</TableCell>
              <TableCell>
                <Badge variant="primary">{localName(aid.category)}</Badge>
              </TableCell>
              <TableCell>
                <AidValue aid={aid} />
              </TableCell>
              <TableCell>
                <VisibilityBadge visibility={aid.visibility} />
              </TableCell>
              <TableCell>
                <AidNotes aid={aid} />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
      {type === 'aid_correct' && (
        <ChangeTable
          request={request}
          value={(field, side) => <Value field={field} side={request[side]} />}
        />
      )}
      <ReasonCard title={t(`aid.request.reason.${type}`)} reason={request.reason} />
    </>
  )
}

function Value({ field, side }: { field: AidRequest['fields'][number]; side: AidSide }) {
  const { t } = useTranslation()
  const value = side[field]
  if (value === null || value === undefined) return '—'
  switch (field) {
    case 'categoryId':
      return side.category ? localName(side.category) : '—'
    case 'aidDate':
      return formatDay(String(value))
    case 'amount':
      return t('common.egp', { amount: formatNumber(Number(value)) })
    case 'quantity':
      return formatNumber(Number(value))
    case 'visibility':
      return t(`aid.visibility.${value}`)
    default:
      return value
  }
}
