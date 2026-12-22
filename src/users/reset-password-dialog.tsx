import { useForm } from '@tanstack/react-form'
import type { QueryKey } from '@tanstack/react-query'
import { KeyRound, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { resetPasswordSchema } from '@/auth/password-schema'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { api } from '@/lib/api'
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
    onSubmit: ({ value }) => reset.mutate(value.newPassword),
  })

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <DialogTitle>{t('users.resetPassword.title')}</DialogTitle>
          <DialogDescription>
            {user.fullName} · <bdi>{user.username}</bdi>
          </DialogDescription>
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
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {t('common.cancel')}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={reset.isPending}>
              {reset.isPending && <Loader2 className="animate-spin" aria-hidden />}
              {t('users.resetPassword.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
