import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { RequestRow } from './api'
import { fieldKey } from './edit-fields'

/** The fields a charity asks to change, old and new side by side, and why. */
export function ChangeTable<Field extends string>({
  request,
  value,
}: {
  request: Pick<RequestRow, 'type' | 'status'> & { fields: Field[] }
  value: (field: Field, side: 'before' | 'after') => ReactNode
}) {
  const { t } = useTranslation()
  const decided = request.status === 'approved' || request.status === 'rejected'
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('edit.field')}</TableHead>
            <TableHead>{t(decided ? 'edit.before' : 'edit.current')}</TableHead>
            <TableHead>{t('edit.proposed')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {request.fields.map((field) => (
            <TableRow key={field}>
              <TableCell className="align-top whitespace-normal text-muted-foreground">
                {t(fieldKey(request.type, field))}
              </TableCell>
              <TableCell className="min-w-28 sm:min-w-36 bg-destructive-soft/50 align-top break-words whitespace-pre-line">
                {value(field, 'before')}
              </TableCell>
              <TableCell className="min-w-28 sm:min-w-36 bg-success-soft/50 align-top font-semibold break-words whitespace-pre-line">
                {value(field, 'after')}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}

export function ReasonCard({ title, reason }: { title: string; reason: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="whitespace-pre-line">{reason}</CardContent>
    </Card>
  )
}
