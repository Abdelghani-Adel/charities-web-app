import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FieldFrame } from '@/components/field-frame'
import { FormDialog } from '@/components/form-dialog'
import { Textarea } from '@/components/ui/textarea'

/** Asks why before an action goes ahead. Mount it to open it. */
export function ReasonDialog({
  title,
  description,
  hint,
  submit,
  maxLength = 1000,
  pending,
  onSubmit,
  onClose,
}: {
  title: string
  description: string
  hint: string
  submit: string
  maxLength?: number
  pending: boolean
  onSubmit: (reason: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <FormDialog
      title={title}
      description={description}
      submit={submit}
      dismiss={t('common.back')}
      pending={pending}
      onSubmit={() => {
        setTried(true)
        if (reason.trim()) onSubmit(reason)
      }}
      onClose={onClose}
    >
      <FieldFrame
        label={t('common.reason')}
        hint={hint}
        required
        errors={tried && !reason.trim() ? [{ message: 'validation.required' }] : undefined}
      >
        {(control) => (
          <Textarea
            {...control}
            maxLength={maxLength}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
      </FieldFrame>
    </FormDialog>
  )
}
