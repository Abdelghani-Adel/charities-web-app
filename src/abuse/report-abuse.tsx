import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Flag, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { today } from '@/aid/schemas'
import { Can } from '@/auth/can'
import { FieldFrame } from '@/components/field-frame'
import { FormDialog } from '@/components/form-dialog'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { errorKey } from '@/lib/error-key'
import { optionalText, requiredText } from '@/lib/fields'
import { sendOnce } from '@/lib/send-once'
import { abuseKey, REPORT_TYPES, sendReport } from './api'

interface Props {
  person: { id: string; fullName: string }
  onSent: () => void
}

/** Same rules as the API (backend-core: abuse/abuse.schemas.ts), with messages. */
const reportSchema = z.object({
  type: requiredText(30),
  incidentDate: optionalText(10).refine(
    (day) => !day || (day >= '2000-01-01' && day <= today()),
    'validation.pastDate',
  ),
  description: requiredText(2000),
})

/** Lets a charity report the person whose file is open (UC-07). */
export function ReportAbuseButton(props: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <Can permission="abuse.report">
      <Button variant="outline" className="text-destructive" onClick={() => setOpen(true)}>
        <Flag />
        {t('abuse.action')}
      </Button>
      {open && <ReportDialog {...props} onClose={() => setOpen(false)} />}
    </Can>
  )
}

function ReportDialog({ person, onSent, onClose }: Props & { onClose: () => void }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const send = useMutation({
    mutationFn: ({ incidentDate, ...values }: z.infer<typeof reportSchema>) =>
      sendReport({ ...values, indigentId: person.id, incidentDate: incidentDate || null }),
    onSuccess: async () => {
      toast.success(t('abuse.sent'))
      onClose()
      onSent()
      await queryClient.invalidateQueries({ queryKey: abuseKey })
    },
  })
  const form = useForm({
    defaultValues: { type: '', incidentDate: '', description: '' },
    validators: { onSubmit: reportSchema },
    onSubmit: sendOnce((value) => send.mutateAsync(value)),
  })

  return (
    <FormDialog
      title={t('abuse.title', { name: person.fullName })}
      description={`${t('abuse.text')} ${t('abuse.warning')}`}
      submit={t('abuse.submit')}
      destructive
      pending={send.isPending}
      onSubmit={() => void form.handleSubmit()}
      onClose={onClose}
    >
      <form.Field name="type">
        {(field) => (
          <FieldFrame label={t('abuse.columns.type')} required errors={field.state.meta.errors}>
            {(control) => (
              <NativeSelect
                {...control}
                name="type"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              >
                <option value="">{t('abuse.chooseType')}</option>
                {REPORT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`abuse.type.${type}`)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FieldFrame>
        )}
      </form.Field>
      <form.Field name="incidentDate">
        {(field) => (
          <FormField
            label={t('abuse.columns.incidentDate')}
            name="incidentDate"
            type="date"
            max={today()}
            value={field.state.value}
            onValueChange={field.handleChange}
            onBlur={field.handleBlur}
            errors={field.state.meta.errors}
          />
        )}
      </form.Field>
      <form.Field name="description">
        {(field) => (
          <FieldFrame
            label={t('abuse.columns.description')}
            hint={t('abuse.descriptionHint')}
            required
            errors={field.state.meta.errors}
          >
            {(control) => (
              <Textarea
                {...control}
                name="description"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              />
            )}
          </FieldFrame>
        )}
      </form.Field>
      {send.error && (
        <Alert variant="danger">
          <TriangleAlert />
          <AlertDescription>{t(errorKey(send.error))}</AlertDescription>
        </Alert>
      )}
    </FormDialog>
  )
}
