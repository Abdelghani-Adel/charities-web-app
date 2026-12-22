import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatNumber } from '@/lib/format'
import type { ImportResult } from './api'

const REASONS = ['registered', 'pending', 'repeated', 'invalid'] as const
const COLUMNS = ['row', 'name', 'nationalId', 'reason'] as const
/** Enough to fix a file by; a page of thousands of rows helps nobody */
const MAX_LISTED = 200

/** How many rows are (or were) added, and every row left out with the reason. */
export function ImportReport({ result, finished }: { result: ImportResult; finished?: boolean }) {
  const { t } = useTranslation()
  const { accepted, skipped, unknown } = result
  const figures = [
    { key: finished ? 'added' : 'new', count: accepted },
    ...REASONS.map((key) => ({ key, count: skipped.filter((s) => s.reason === key).length })),
  ]
  // Rows to fix come first
  const listed = [...skipped]
    .sort((a, b) => Number(b.reason === 'invalid') - Number(a.reason === 'invalid') || a.row - b.row)
    .slice(0, MAX_LISTED)

  return (
    <>
      <Card>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 shell:grid-cols-5">
            {figures.map(({ key, count }) => (
              <div key={key} className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-muted-foreground">{t(`import.figures.${key}`)}</dt>
                <dd className="text-2xl font-bold">{formatNumber(count)}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      {!finished && (!!unknown.districts.length || !!unknown.types.length) && (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertDescription>
            {t('import.unknown.text')}
            <ul className="mt-1 list-disc ps-5">
              {(['districts', 'types'] as const)
                .filter((key) => unknown[key].length)
                .map((key) => (
                  <li key={key}>
                    {t(`import.unknown.${key}`)} {unknown[key].join(t('common.comma'))}
                  </li>
                ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {!!listed.length && (
        <Card className="gap-0 py-0">
          <h3 className="border-b px-6 py-3 font-semibold">{t('import.skipped')}</h3>
          <Table>
            <TableHeader>
              <TableRow>
                {COLUMNS.map((key) => (
                  <TableHead key={key}>{t(`import.columns.${key}`)}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {listed.map((row) => (
                <TableRow key={row.row}>
                  <TableCell>{row.row}</TableCell>
                  <TableCell>{row.fullName || '—'}</TableCell>
                  <TableCell>
                    <bdi>{row.nationalId || '—'}</bdi>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    {row.reason === 'invalid'
                      ? row.problems.map((p) => t(`import.problems.${p}`)).join(' ')
                      : t(`import.reasons.${row.reason}`)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {skipped.length > listed.length && (
            <p className="border-t px-6 py-3 text-muted-foreground">
              {t('import.more', { shown: formatNumber(skipped.length - listed.length) })}
            </p>
          )}
        </Card>
      )}
    </>
  )
}
