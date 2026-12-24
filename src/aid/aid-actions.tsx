import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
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
import { type AidRequest, registryKey } from '@/indigents/api'
import { hasCode, type ApiError } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { toNumber } from '@/lib/text'
import { AidFields } from './aid-fields'
import { SimilarAid } from './aid-parts'
import {
  type Aid,
  aidKey,
  cancelAid,
  correctAid,
  type DuplicateAid,
  requestAidChange,
} from './api'
import type { AidValues } from './schemas'
import { useAidForm } from './use-aid-form'

/**
 * Correct or cancel, on the charity's own aid that is not cancelled yet (FR-D6):
 * at once for 24 hours, then by request.
 */
export function AidActions({
  aid,
  name,
  cancelOnly = false,
}: {
  aid: Aid
  name: string
  /** Where a mistake is undone, not corrected */
  cancelOnly?: boolean
}) {
  const { t } = useTranslation()
  const user = useUser()
  const [open, setOpen] = useState<'correct' | 'cancel'>()
  if (!can(user, 'aid.record') || aid.charity.id !== user.charity?.id || aid.status !== 'active')
    return null
  if (aid.request)
    return (
      <Link
        to="/charity/requests/$requestId"
        params={{ requestId: aid.request.id }}
        className="font-medium text-primary hover:underline"
      >
        {t(`aid.request.open.${aid.request.status}`)}
      </Link>
    )
  const Dialog = open === 'correct' ? CorrectDialog : CancelDialog
  const label = aid.locked ? 'request' : 'action'
  return (
    <div className="flex gap-1">
      {!cancelOnly && (
        <Button size="sm" variant="outline" onClick={() => setOpen('correct')}>
          <SquarePen />
          {t(`aid.correct.${label}`)}
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={() => setOpen('cancel')}>
        <Ban />
        {t(cancelOnly && !aid.locked ? 'aid.undoReceipt.action' : `aid.cancel.${label}`)}
      </Button>
      {open && (
        <Dialog aid={aid} name={name} receipt={cancelOnly} onClose={() => setOpen(undefined)} />
      )}
    </div>
  )
}

/** Changes a request the reviewers returned and sends it again. */
export function ResendAidRequest({ request, onSent }: { request: AidRequest; onSent: () => void }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const Dialog = request.type === 'aid_correct' ? CorrectDialog : CancelDialog
  return (
    <div>
      <Button onClick={() => setOpen(true)}>
        <SquarePen />
        {t('aid.request.complete')}
      </Button>
      {open && (
        <Dialog
          aid={request.aid}
          name={request.fullName}
          returned={request}
          onSaved={onSent}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

interface DialogProps {
  aid: Aid
  /** The person who received it */
  name: string
  /** The returned request to send again */
  returned?: AidRequest
  /** From a distribution, where cancelling puts the person back on its list */
  receipt?: boolean
  onSaved?: () => void
  onClose: () => void
}

/** Refreshes the aid lists, and the registry for its "served by my charity" filter. */
function useSaveAid<T = void>(
  run: (input: T) => Promise<unknown>,
  done: string,
  { returned, onSaved, onClose }: DialogProps,
) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: async () => {
      if (onSaved) onSaved()
      else {
        toast.success(t(done))
        onClose()
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: aidKey }),
        queryClient.invalidateQueries({ queryKey: registryKey }),
      ])
    },
    // The 24 hours may have passed meanwhile: the fresh record turns the dialog into a request
    onError: (error) => {
      if (!returned && hasCode(error, 'CONFLICT'))
        void queryClient.invalidateQueries({ queryKey: aidKey })
    },
  })
}

/** The reviewers' part of a form: why the charity asks. */
function RequestReason({
  value,
  onValueChange,
  missing,
}: {
  value: string
  onValueChange: (value: string) => void
  missing: boolean
}) {
  const { t } = useTranslation()
  return (
    <FieldFrame
      label={t('aid.request.reason.aid_correct')}
      hint={t('edit.reasonHint')}
      required
      errors={missing ? [{ message: 'validation.required' }] : undefined}
    >
      {(control) => (
        <Textarea
          {...control}
          className="min-h-16"
          maxLength={500}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
        />
      )}
    </FieldFrame>
  )
}

function CorrectDialog(props: DialogProps) {
  const { aid, name, returned, onClose } = props
  const { t } = useTranslation()
  const { charity } = useUser()
  /** A warning, with the category and date it is about */
  const [warning, setWarning] = useState<{ about: AidValues; found: DuplicateAid }>()
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const [why, setWhy] = useState(returned?.reason ?? '')
  const applies = (values: AidValues) =>
    warning?.about.categoryId === values.categoryId && warning.about.aidDate === values.aidDate

  const save = useSaveAid(
    async (values: AidValues) => {
      try {
        const changes = {
          ...values,
          value: toNumber(values.value),
          reason: applies(values) ? reason : undefined,
        }
        await (aid.locked
          ? requestAidChange(aid.id, { type: 'aid_correct', changes, reason: why }, returned?.id)
          : correctAid(aid.id, changes))
      } catch (error) {
        if (hasCode(error, 'DUPLICATE_AID')) {
          setReason(returned?.after.duplicateOverrideReason ?? '')
          setTried(false)
          setWarning({ about: values, found: (error as ApiError).details as DuplicateAid })
        }
        throw error
      }
    },
    aid.locked ? 'aid.request.sent' : 'aid.correct.done',
    props,
  )
  const shown = { ...aid, ...returned?.after }
  const form = useAidForm(
    {
      categoryId: shown.category.id,
      value: String(shown.amount ?? shown.quantity ?? ''),
      aidDate: shown.aidDate,
      visibility: shown.visibility,
      description: shown.description ?? '',
      notes: shown.notes ?? '',
    },
    (values) => {
      setTried(true)
      if (aid.locked && !why.trim()) return
      if (!applies(values) || reason.trim()) return save.mutateAsync(values).catch(() => undefined)
    },
  )

  return (
    <FormDialog
      title={t(aid.locked ? 'aid.request.title.aid_correct' : 'aid.correct.title', { name })}
      description={`${t(aid.locked ? 'aid.request.text' : 'aid.directText')} ${t('aid.correct.text')}`}
      submit={t(aid.locked ? 'aid.request.submit' : 'common.save')}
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
      {aid.locked && (
        <RequestReason value={why} onValueChange={setWhy} missing={tried && !why.trim()} />
      )}
      {/* A warning is not a failure: it is shown above */}
      {!hasCode(save.error, 'DUPLICATE_AID') && <Failure error={save.error} />}
    </FormDialog>
  )
}

function CancelDialog(props: DialogProps) {
  const { aid, name, returned, onClose } = props
  const { t } = useTranslation()
  const text = props.receipt && !aid.locked ? 'aid.undoReceipt' : 'aid.cancel'
  const [reason, setReason] = useState(
    returned?.reason ?? (text === 'aid.undoReceipt' ? t('aid.undoReceipt.ready') : ''),
  )
  const [tried, setTried] = useState(false)
  const save = useSaveAid(
    () =>
      aid.locked
        ? requestAidChange(aid.id, { type: 'aid_cancel', reason }, returned?.id)
        : cancelAid(aid.id, reason),
    aid.locked ? 'aid.request.sent' : `${text}.done`,
    props,
  )
  return (
    <FormDialog
      title={t(aid.locked ? 'aid.request.title.aid_cancel' : `${text}.title`, { name })}
      description={aid.locked ? `${t('aid.request.text')} ${t('aid.request.cancelText')}` : t(`${text}.text`)}
      submit={t(aid.locked ? 'aid.request.submit' : `${text}.submit`)}
      dismiss={t('common.back')}
      destructive={!aid.locked}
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
