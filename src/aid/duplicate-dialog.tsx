import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FieldFrame } from '@/components/field-frame'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { AidValue } from './aid-parts'
import type { DuplicateAid } from './api'

/** By person: the reason to give it again, or null to leave them out */
export type Decisions = ReadonlyMap<string, string | null>

/** For each person who recently received the same: continue with a reason, or leave them out. */
export function DuplicateDialog({
  duplicates,
  nameOf,
  ownCharityId,
  total,
  pending,
  onSave,
  onClose,
}: {
  duplicates: DuplicateAid
  nameOf: (indigentId: string) => string
  ownCharityId: string | undefined
  /** Everyone chosen, warned or not */
  total: number
  pending: boolean
  onSave: (decisions: Decisions) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [decisions, setDecisions] = useState<Decisions>(new Map())
  const [tried, setTried] = useState(false)
  const { warnings, days } = duplicates
  const decide = (id: string, answer: string | null) =>
    setDecisions(new Map(decisions).set(id, answer))
  // Someone without an answer yet is to continue, with the reason still to write
  const answers = new Map(
    warnings.map(({ indigentId: id }) => [id, decisions.has(id) ? decisions.get(id)! : '']),
  )
  const left = total - [...answers.values()].filter((answer) => answer === null).length

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl"
      >
        <DialogTitle>
          {t('aid.duplicate.title', {
            warned: formatNumber(warnings.length),
            total: formatNumber(total),
          })}
        </DialogTitle>
        <DialogDescription>{t('aid.duplicate.text', { count: days })}</DialogDescription>
        {warnings.map(({ indigentId, aid }) => {
          const name = nameOf(indigentId)
          const answer = answers.get(indigentId) ?? null
          return (
            <section
              key={indigentId}
              aria-label={name}
              className="flex min-w-0 flex-col gap-3 rounded-lg border p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{name}</h3>
                <div className="flex gap-4">
                  {(['include', 'exclude'] as const).map((choice) => (
                    <label key={choice} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name={`decision-${indigentId}`}
                        className="size-4 accent-primary"
                        checked={(answer === null) === (choice === 'exclude')}
                        onChange={() => decide(indigentId, choice === 'exclude' ? null : '')}
                      />
                      {t(`aid.duplicate.${choice}`)}
                    </label>
                  ))}
                </div>
              </div>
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
              {answer === null ? (
                <p className="text-xs text-muted-foreground">{t('aid.duplicate.excluded')}</p>
              ) : (
                <FieldFrame
                  label={t('aid.duplicate.reason')}
                  hint={t('aid.duplicate.reasonHint')}
                  required
                  errors={
                    tried && !answer.trim() ? [{ message: 'validation.required' }] : undefined
                  }
                >
                  {(control) => (
                    <Textarea
                      {...control}
                      className="min-h-16"
                      maxLength={500}
                      value={answer}
                      onChange={(e) => decide(indigentId, e.target.value)}
                    />
                  )}
                </FieldFrame>
              )}
            </section>
          )
        })}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t('aid.duplicate.back')}</Button>
          </DialogClose>
          <Button
            disabled={pending || !left}
            onClick={() => {
              setTried(true)
              if ([...answers.values()].every((answer) => answer === null || answer.trim()))
                onSave(answers)
            }}
          >
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            {t('aid.duplicate.save', { count: left, shown: formatNumber(left) })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
