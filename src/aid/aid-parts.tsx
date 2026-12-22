import { cn } from 'cn'
import { Ban, Globe, Lock, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { NativeSelect } from '@/components/ui/native-select'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import type { AidCategory } from '@/lists/api'
import type { Aid, Visibility } from './api'

/** What was given: the amount or count, and its description. */
export function AidValue({
  aid,
}: {
  aid: Pick<Aid, 'amount' | 'quantity' | 'description' | 'status'>
}) {
  const { t } = useTranslation()
  return (
    <div className={cn(aid.status === 'cancelled' && 'text-muted-foreground line-through')}>
      {aid.amount !== null
        ? t('common.egp', { amount: formatNumber(aid.amount) })
        : aid.quantity !== null && formatNumber(aid.quantity)}
      {aid.description && (
        <span className="block max-w-70 text-xs whitespace-normal text-muted-foreground">
          {aid.description}
        </span>
      )}
    </div>
  )
}

/** The aid behind a duplicate warning. */
export function SimilarAid({
  aid,
  ownCharityId,
}: {
  aid: Aid[]
  ownCharityId: string | undefined
}) {
  const { t } = useTranslation()
  return (
    <Table>
      <TableBody>
        {aid.map((given) => (
          <TableRow key={given.id}>
            <TableCell>{formatDay(given.aidDate)}</TableCell>
            <TableCell>{localName(given.category)}</TableCell>
            <TableCell>
              <AidValue aid={given} />
            </TableCell>
            <TableCell>
              {localName(given.charity)}
              {given.charity.id === ownCharityId && ` (${t('aid.yours')})`}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const { t } = useTranslation()
  const Icon = visibility === 'public' ? Globe : Lock
  return (
    <Badge variant={visibility === 'public' ? 'info' : 'neutral'}>
      <Icon aria-hidden />
      {t(`aid.visibility.${visibility}`)}
    </Badge>
  )
}

/** Whether it was cancelled, its notes, and the reason when it was given despite a warning. */
export function AidNotes({
  aid,
}: {
  aid: Pick<Aid, 'notes' | 'duplicateOverrideReason' | 'status' | 'cancelReason'>
}) {
  const { t } = useTranslation()
  return (
    <div className="flex max-w-60 flex-col gap-1 whitespace-normal">
      {aid.status === 'cancelled' && (
        <>
          <Badge variant="destructive">
            <Ban aria-hidden />
            {t('aid.status.cancelled')}
          </Badge>
          {aid.cancelReason && (
            <span className="text-xs text-muted-foreground">{aid.cancelReason}</span>
          )}
        </>
      )}
      {aid.notes}
      {aid.duplicateOverrideReason && (
        <>
          <Badge variant="warning">
            <TriangleAlert aria-hidden />
            {t('aid.overridden')}
          </Badge>
          <span className="text-xs text-muted-foreground">{aid.duplicateOverrideReason}</span>
        </>
      )}
    </div>
  )
}

/** Filters aid by category; switched-off ones too, since old aid has them. */
export function CategoryFilter({
  categories,
  value,
  onValueChange,
}: {
  categories: AidCategory[]
  value: string | null
  onValueChange: (id: string | null) => void
}) {
  const { t } = useTranslation()
  return (
    <NativeSelect
      className="sm:w-44"
      aria-label={t('aid.fields.category')}
      value={value ?? ''}
      onChange={(e) => onValueChange(e.target.value || null)}
    >
      <option value="">{t('aid.anyCategory')}</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {localName(category)}
        </option>
      ))}
    </NativeSelect>
  )
}
