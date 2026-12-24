import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Ban, CircleCheck, Plus, SquarePen } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { today } from '@/aid/schemas'
import { can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { FieldFrame } from '@/components/field-frame'
import { FormDialog } from '@/components/form-dialog'
import { FormError } from '@/components/form-error'
import { FormField } from '@/components/form-field'
import { ReasonDialog } from '@/components/reason-dialog'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/api'
import { localName } from '@/lib/local-name'
import { sendOnce } from '@/lib/send-once'
import { toNumber } from '@/lib/text'
import { useAction } from '@/lib/use-action'
import { type CaseDetails, type Contribution, fundraisingKey, isRunning } from './api'
import { closeSchema, contributionSchema, type ContributionValues } from './schemas'

/** What the user may do with a case that has not ended. */
export function CaseActions({ item }: { item: CaseDetails }) {
  const { t } = useTranslation()
  const user = useUser()
  const [open, setOpen] = useState<'contribute' | 'close'>()
  if (!isRunning(item)) return null
  const manages = can(user, 'fundraising.manage') && item.charity.id === user.charity?.id
  const onClose = () => setOpen(undefined)
  return (
    <div className="flex flex-wrap gap-3">
      {can(user, 'fundraising.contribute') && (
        <Button onClick={() => setOpen('contribute')}>
          <Plus />
          {t('fundraising.contribute.action')}
        </Button>
      )}
      {manages && (
        <>
          <Button variant="outline" asChild>
            <Link to="/charity/fundraising/$caseId/edit" params={{ caseId: item.id }}>
              <SquarePen />
              {t('fundraising.edit.action')}
            </Link>
          </Button>
          <Button variant="outline" onClick={() => setOpen('close')}>
            <CircleCheck />
            {t('fundraising.close.action')}
          </Button>
        </>
      )}
      {open === 'contribute' && <ContributeDialog caseId={item.id} onClose={onClose} />}
      {open === 'close' && <CloseDialog caseId={item.id} onClose={onClose} />}
    </div>
  )
}

interface DialogProps {
  caseId: string
  onClose: () => void
}

/** Sends a dialog's form, then shows the case as it became. */
function useSend<T>(path: string, toBody: (values: T) => unknown, done: string, onClose: () => void) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: T) => api.post(path, toBody(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: fundraisingKey })
      toast.success(t(done))
      onClose()
    },
  })
}

function ContributeDialog({ caseId, onClose }: DialogProps) {
  const { t } = useTranslation()
  const { charity } = useUser()
  const send = useSend(
    `/fundraising/${caseId}/contributions`,
    (values: ContributionValues) => ({ ...values, amount: toNumber(values.amount) }),
    'fundraising.contribute.done',
    onClose,
  )
  const form = useForm({
    defaultValues: {
      source: charity ? 'charity' : 'donor',
      sourceName: '',
      amount: '',
      contributionDate: today(),
      notes: '',
    } as ContributionValues,
    validators: { onSubmit: contributionSchema },
    onSubmit: sendOnce((value) => send.mutateAsync(value)),
  })
  return (
    <FormDialog
      title={t('fundraising.contribute.action')}
      description={t('fundraising.outside')}
      submit={t('fundraising.contribute.submit')}
      pending={send.isPending}
      onSubmit={() => void form.handleSubmit()}
      onClose={onClose}
    >
      {charity && (
        <form.Field name="source">
          {(field) => (
            <FieldFrame label={t('fundraising.fields.source')} required>
              {(control) => (
                <NativeSelect
                  {...control}
                  name="source"
                  value={field.state.value}
                  onChange={(e) =>
                    field.handleChange(e.target.value as ContributionValues['source'])
                  }
                >
                  <option value="charity">
                    {localName(charity)} ({t('aid.yours')})
                  </option>
                  <option value="donor">{t('fundraising.contribute.donor')}</option>
                </NativeSelect>
              )}
            </FieldFrame>
          )}
        </form.Field>
      )}
      <form.Subscribe selector={(state) => state.values.source}>
        {(source) =>
          source === 'donor' && (
            <form.Field name="sourceName">
              {(field) => (
                <FormField
                  label={t('fundraising.fields.sourceName')}
                  hint={t('fundraising.contribute.nameHint')}
                  name="sourceName"
                  maxLength={120}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                  onBlur={field.handleBlur}
                  errors={field.state.meta.errors}
                />
              )}
            </form.Field>
          )
        }
      </form.Subscribe>
      <form.Field name="amount">
        {(field) => (
          <FormField
            label={t('fundraising.fields.amount')}
            name="amount"
            inputMode="decimal"
            required
            value={field.state.value}
            onValueChange={field.handleChange}
            onBlur={field.handleBlur}
            errors={field.state.meta.errors}
          />
        )}
      </form.Field>
      <form.Field name="contributionDate">
        {(field) => (
          <FormField
            label={t('fundraising.fields.contributionDate')}
            name="contributionDate"
            type="date"
            max={today()}
            required
            value={field.state.value}
            onValueChange={field.handleChange}
            onBlur={field.handleBlur}
            errors={field.state.meta.errors}
          />
        )}
      </form.Field>
      <form.Field name="notes">
        {(field) => (
          <FieldFrame label={t('fundraising.fields.notes')} errors={field.state.meta.errors}>
            {(control) => (
              <Textarea
                {...control}
                className="min-h-16"
                name="notes"
                maxLength={500}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              />
            )}
          </FieldFrame>
        )}
      </form.Field>
      <FormError error={send.error} />
    </FormDialog>
  )
}

const OUTCOMES = ['closed', 'cancelled'] as const

function CloseDialog({ caseId, onClose }: DialogProps) {
  const { t } = useTranslation()
  const send = useSend(
    `/fundraising/${caseId}/close`,
    (values: { outcome: string; note: string }) => values,
    'fundraising.close.done',
    onClose,
  )
  const form = useForm({
    defaultValues: { outcome: 'closed' as (typeof OUTCOMES)[number], note: '' },
    validators: { onSubmit: closeSchema },
    onSubmit: sendOnce((value) => send.mutateAsync(value)),
  })
  return (
    <FormDialog
      title={t('fundraising.close.action')}
      description={t('fundraising.close.text')}
      submit={t('fundraising.close.action')}
      dismiss={t('common.back')}
      pending={send.isPending}
      onSubmit={() => void form.handleSubmit()}
      onClose={onClose}
    >
      <form.Field name="outcome">
        {(field) => (
          <FieldFrame label={t('fundraising.fields.outcome')} required>
            {(control) => (
              <NativeSelect
                {...control}
                name="outcome"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value as (typeof OUTCOMES)[number])}
              >
                {OUTCOMES.map((outcome) => (
                  <option key={outcome} value={outcome}>
                    {t(`fundraising.close.outcome.${outcome}`)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FieldFrame>
        )}
      </form.Field>
      <form.Field name="note">
        {(field) => (
          <FieldFrame
            label={t('fundraising.fields.outcomeNote')}
            hint={t('fundraising.close.noteHint')}
            required
            errors={field.state.meta.errors}
          >
            {(control) => (
              <Textarea
                {...control}
                name="note"
                maxLength={1000}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              />
            )}
          </FieldFrame>
        )}
      </form.Field>
      <FormError error={send.error} />
    </FormDialog>
  )
}

export function CancelContributionButton({
  caseId,
  contribution,
}: {
  caseId: string
  contribution: Contribution
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const cancel = useAction({
    run: (reason: string) =>
      api.post(`/fundraising/${caseId}/contributions/${contribution.id}/cancel`, { reason }),
    refresh: fundraisingKey,
    done: 'fundraising.cancel.done',
    onDone: () => setOpen(false),
  })
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        <Ban />
        {t('fundraising.cancel.action')}
      </Button>
      {open && (
        <ReasonDialog
          title={t('fundraising.cancel.title')}
          description={t('fundraising.cancel.text')}
          hint={t('fundraising.cancel.hint')}
          submit={t('fundraising.cancel.title')}
          pending={cancel.isPending}
          onSubmit={cancel.mutate}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
