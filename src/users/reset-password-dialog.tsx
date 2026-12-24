import { useForm } from '@tanstack/react-form'
import type { QueryKey } from '@tanstack/react-query'
import { KeyRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { resetPasswordSchema } from '@/auth/password-schema'
import { FormDialog } from '@/components/form-dialog'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { sendOnce } from '@/lib/send-once'
import { useAction } from '@/lib/use-action'

const FIELDS = ['newPassword', 'confirmPassword'] as const

/** Sets a temporary password for another user (FR-A3). */
export function ResetPasswordDialog({
  user,
  refresh,
  onClose,
}: {
  user: { id: string; fullName: string; username: string }
  /** Query to refresh afterwards */
  refresh: QueryKey
  onClose: () => void
}) {
  const { t } = useTranslation()
  const reset = useAction({
    run: (newPassword: string) => api.post(`/users/${user.id}/reset-password`, { newPassword }),
    refresh,
    done: 'users.resetPassword.done',
    onDone: onClose,
  })
  const form = useForm({
    defaultValues: { newPassword: '', confirmPassword: '' },
    validators: { onSubmit: resetPasswordSchema(user.username) },
    onSubmit: sendOnce(({ newPassword }) => reset.mutateAsync(newPassword)),
  })

  return (
    <FormDialog
      title={t('users.resetPassword.title')}
      description={
        <>
          {user.fullName} · <bdi>{user.username}</bdi>
        </>
      }
      submit={t('users.resetPassword.submit')}
      pending={reset.isPending}
      onSubmit={() => void form.handleSubmit()}
      onClose={onClose}
    >
      <Alert variant="warning">
        <KeyRound />
        <AlertDescription>{t('users.resetPassword.text')}</AlertDescription>
      </Alert>
      {FIELDS.map((name) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <FormField
              label={t(`auth.changePassword.${name}`)}
              hint={name === 'newPassword' ? t('auth.changePassword.hint') : undefined}
              type="password"
              required
              name={name}
              autoComplete="new-password"
              value={field.state.value}
              onValueChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>
      ))}
    </FormDialog>
  )
}
