import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { SimilarAid } from '@/aid/aid-parts'
import { aidKey, type DuplicateAid } from '@/aid/api'
import { useUser } from '@/auth/use-user'
import { FieldFrame } from '@/components/field-frame'
import { FormDialog } from '@/components/form-dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { registryKey } from '@/indigents/api'
import { type ApiError, hasCode } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { receive } from './api'

/** One tap saves the aid. Only someone who recently received the same takes a reason first. */
export function ReceiveButton({
  distributionId,
  indigentId,
  name,
  day,
  disabled = false,
}: {
  distributionId: string
  indigentId: string
  name: string
  /** When they received, if not today */
  day?: string
  disabled?: boolean
}) {
  const { t } = useTranslation()
  const { charity } = useUser()
  const queryClient = useQueryClient()
  const [warning, setWarning] = useState<DuplicateAid>()
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: aidKey }),
      queryClient.invalidateQueries({ queryKey: registryKey }),
    ])
  const save = useMutation({
    mutationFn: (why?: string) => receive(distributionId, indigentId, { reason: why, day }),
    onSuccess: async () => {
      toast.success(t('distributions.receive.done', { name }))
      setWarning(undefined)
      // The button stays busy until the row shows it
      await refresh()
    },
    onError: async (error) => {
      if (hasCode(error, 'DUPLICATE_AID'))
        return setWarning((error as ApiError).details as DuplicateAid)
      toast.error(t(errorKey(error)))
      // A colleague was faster, or the distribution ended meanwhile
      if (hasCode(error, 'CONFLICT', 'NOT_FOUND')) await refresh()
    },
  })
  return (
    <>
      <Button
        className="h-11 min-w-28"
        aria-label={t('distributions.receive.label', { name })}
        disabled={disabled || save.isPending}
        onClick={() => save.mutate(undefined)}
      >
        {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check />}
        {t('distributions.receive.action')}
      </Button>
      {warning && (
        <FormDialog
          title={t('distributions.receive.warnTitle', { name })}
          description={t('distributions.receive.warnText')}
          submit={t('distributions.receive.submit')}
          pending={save.isPending}
          onSubmit={() => {
            setTried(true)
            if (reason.trim()) save.mutate(reason)
          }}
          onClose={() => setWarning(undefined)}
        >
          <SimilarAid
            aid={warning.warnings.flatMap((one) => one.aid)}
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
        </FormDialog>
      )}
    </>
  )
}
