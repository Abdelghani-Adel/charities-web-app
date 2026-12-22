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
import type { EditRequest } from './api'
import { factOf } from './edit-fields'
import { FactValue } from './indigent-facts'

/** The fields a charity asks to change, old and new side by side, and why (FR-C5). */
export function EditDiff({ request }: { request: EditRequest }) {
  const { t } = useTranslation()
  const decided = request.status === 'approved' || request.status === 'rejected'
  return (
    <>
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
            {request.fields.map((field) => {
              const fact = factOf(field)
              return (
                <TableRow key={field}>
                  <TableCell className="align-top text-muted-foreground">
                    {t(`indigents.fields.${fact}`)}
                  </TableCell>
                  <TableCell className="min-w-36 bg-destructive-soft/50 align-top break-words whitespace-pre-line">
                    <FactValue fact={fact} data={request.before} />
                  </TableCell>
                  <TableCell className="min-w-36 bg-success-soft/50 align-top font-semibold break-words whitespace-pre-line">
                    <FactValue fact={fact} data={request.after} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('edit.reason')}</CardTitle>
        </CardHeader>
        <CardContent className="whitespace-pre-line">{request.reason}</CardContent>
      </Card>
    </>
  )
}
