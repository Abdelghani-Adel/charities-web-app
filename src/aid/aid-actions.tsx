import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Ban, SquarePen, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { FieldFrame } from '@/components/field-frame'
import { FormDialog } from '@/components/form-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { registryKey } from '@/indigents/api'
import { hasCode, type ApiError } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { toNumber } from '@/lib/text'
import { AidFields } from './aid-fields'
import { SimilarAid } from './aid-parts'
import { type Aid, aidKey, cancelAid, correctAid, type DuplicateAid } from './api'
import type { AidValues } from './schemas'
import { useAidForm } from './use-aid-form'

/** Correct or cancel, on the charity's own aid that is not cancelled yet (FR-D6). */
export function AidActions({ aid, name }: { aid: Aid; name: string }) {
  const { t } = useTranslation()
  const user = useUser()
  const [open, setOpen] = useState<'correct' | 'cancel'>()
  if (!can(user, 'aid.record') || aid.charity.id !== user.charity?.id || aid.status !== 'active')
    return null
  const Dialog = open === 'correct' ? CorrectDialog : CancelDialog
  return (
    <div className="flex gap-1">
      <Button size="sm" variant="outline" onClick={() => setOpen('correct')}>
        <SquarePen />
        {t('aid.correct.action')}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen('cancel')}>
        <Ban />
        {t('aid.cancel.action')}
      </Button>
      {open && <Dialog aid={aid} name={name} onClose={() => setOpen(undefined)} />}
    </div>
  )
}

interface DialogProps {
  aid: Aid
  /** The person who received it */
  name: string
  onClose: () => void
}

/** Refreshes the aid lists, and the registry for its "served by my charity" filter. */
function useSaveAid<T = void>(run: (input: T) => Promise<unknown>, done: string, onClose: () => void) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: aidKey }),
        queryClient.invalidateQueries({ queryKey: registryKey }),
      ])
      toast.success(t(done))
      onClose()
    },
  })
}

function CorrectDialog({ aid, name, onClose }: DialogProps) {
  const { t } = useTranslation()
  const { charity } = useUser()
  /** A warning, with the category and date it is about */
  const [warning, setWarning] = useState<{ about: AidValues; found: DuplicateAid }>()
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const applies = (values: AidValues) =>
    warning?.about.categoryId === values.categoryId && warning.about.aidDate === values.aidDate

  const save = useSaveAid(
    async (values: AidValues) => {
      try {
        await correctAid(aid.id, {
          ...values,
          value: toNumber(values.value),
          reason: applies(values) ? reason : undefined,
        })
      } catch (error) {
        if (hasCode(error, 'DUPLICATE_AID')) {
          setReason('')
          setTried(false)
          setWarning({ about: values, found: (error as ApiError).details as DuplicateAid })
        }
        throw error
      }
    },
    'aid.correct.done',
    onClose,
  )
  const form = useAidForm(
    {
      categoryId: aid.category.id,
      value: String(aid.amount ?? aid.quantity ?? ''),
      aidDate: aid.aidDate,
      visibility: aid.visibility,
      description: aid.description ?? '',
      notes: aid.notes ?? '',
    },
    (values) => {
      setTried(true)
      if (!applies(values) || reason.trim()) save.mutate(values)
    },
  )

  return (
    <FormDialog
      title={t('aid.correct.title', { name })}
      description={t('aid.correct.text')}
      submit={t('common.save')}
      pending={save.isPending}
      onSubmit={() => void form.handleSubmit()}
      onClose={onClose}
    >
      <div className="grid items-start gap-4 shell:grid-cols-2">
        <AidFields form={form} single />
      </div>
      <form.Subscribe selector={(s) => s.values}>
        {(values) =>
          warning &&
          applies(values) && (
            <section
              aria-label={t('aid.correct.similar')}
              className="flex min-w-0 flex-col gap-3 rounded-lg border p-3"
            >
              <Alert variant="warning">
                <TriangleAlert />
                <AlertDescription>
                  {t('aid.correct.similarText', { count: warning.found.days })}
                </AlertDescription>
              </Alert>
              <SimilarAid
                aid={warning.found.warnings.flatMap((one) => one.aid)}
                ownCharityId={charity?.id}
              />
              <FieldFrame
                label={t('aid.duplicate.reason')}
                hint={t('aid.duplicate.reasonHint')}
                required
                errors={tried && !reason.trim() ? [{ message: 'validation.required' }] : undefined}
              >
                {(control) => (
                  <Textarea
                    {...control}
                    className="min-h-16"
                    maxLength={500}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                )}
              </FieldFrame>
            </section>
          )
        }
      </form.Subscribe>
      {/* A warning is not a failure: it is shown above */}
      {!hasCode(save.error, 'DUPLICATE_AID') && <Failure error={save.error} />}
    </FormDialog>
  )
}

function CancelDialog({ aid, name, onClose }: DialogProps) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const save = useSaveAid(() => cancelAid(aid.id, reason), 'aid.cancel.done', onClose)
  return (
    <FormDialog
      title={t('aid.cancel.title', { name })}
      description={t('aid.cancel.text')}
      submit={t('aid.cancel.submit')}
      dismiss={t('common.back')}
      destructive
      pending={save.isPending}
      onSubmit={() => {
        setTried(true)
        if (reason.trim()) save.mutate()
      }}
      onClose={onClose}
    >
      <FieldFrame
        label={t('aid.cancel.reason')}
        hint={t('aid.cancel.reasonHint')}
        required
        errors={tried && !reason.trim() ? [{ message: 'validation.required' }] : undefined}
      >
        {(control) => (
          <Textarea
            {...control}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
      </FieldFrame>
      <Failure error={save.error} />
    </FormDialog>
  )
}

function Failure({ error }: { error: Error | null }) {
  const { t } = useTranslation()
  if (!error) return null
  return (
    <Alert variant="danger">
      <TriangleAlert />
      <AlertDescription>{t(errorKey(error))}</AlertDescription>
    </Alert>
  )
}
