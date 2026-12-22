import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router'
import { Check, KeyRound, Loader2, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { homePath, landingPath } from '@/auth/access'
import { passwordSchema } from '@/auth/password-schema'
import { changePassword, forgetUser, loadUser } from '@/auth/session'
import { useLogout } from '@/auth/use-logout'
import { FormField } from '@/components/form-field'
import { LanguageSwitch } from '@/components/language-switch'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { hasCode } from '@/lib/api'
import { errorKey } from '@/lib/error-key'

/** Forced after an admin sets the password (FR-A4), and open to anyone from the user menu. */
export const Route = createFileRoute('/change-password')({
  validateSearch: z.object({ redirect: z.string().optional().catch(undefined) }),
  beforeLoad: async ({ context }) => {
    const user = await loadUser(context.queryClient)
    if (!user) throw redirect({ to: '/login' })
    return { user }
  },
  component: ChangePasswordPage,
})

const FIELDS = [
  { name: 'currentPassword', autoComplete: 'current-password' },
  { name: 'newPassword', autoComplete: 'new-password' },
  { name: 'confirmPassword', autoComplete: 'new-password' },
] as const

function ChangePasswordPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const { user, queryClient } = Route.useRouteContext()
  const search = Route.useSearch()
  const logout = useLogout()

  const save = useMutation({
    mutationFn: async (body: { currentPassword: string; newPassword: string }) => {
      await changePassword(body)
      forgetUser(queryClient)
    },
    onSuccess: () => {
      toast.success(t('auth.changePassword.done'))
      router.history.replace(landingPath(user, search.redirect))
    },
  })

  const form = useForm({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    validators: { onSubmit: passwordSchema(user.username) },
    onSubmit: ({ value: { currentPassword, newPassword } }) =>
      // The failure is shown from save.error
      save.mutateAsync({ currentPassword, newPassword }).catch(() => undefined),
  })

  return (
    <main className="flex min-h-svh flex-col items-center gap-6 p-4 shell:p-8">
      <LanguageSwitch className="self-end" />
      <div className="flex w-full flex-1 items-start justify-center shell:items-center">
        <Card className="w-full max-w-120">
          <CardContent>
            <form
              noValidate
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                void form.handleSubmit()
              }}
            >
              {user.mustChangePassword && (
                <Alert variant="warning">
                  <KeyRound />
                  <AlertDescription>{t('auth.changePassword.forced')}</AlertDescription>
                </Alert>
              )}
              <h1 className="text-2xl font-bold">{t('auth.changePassword.title')}</h1>
              {save.error && (
                <Alert variant="danger">
                  <TriangleAlert />
                  <AlertDescription>
                    {t(
                      hasCode(save.error, 'INVALID_CREDENTIALS')
                        ? 'validation.currentPasswordWrong'
                        : errorKey(save.error),
                    )}
                  </AlertDescription>
                </Alert>
              )}
              {FIELDS.map(({ name, autoComplete }) => (
                <form.Field key={name} name={name}>
                  {(field) => (
                    <FormField
                      label={t(`auth.changePassword.${name}`)}
                      hint={name === 'newPassword' ? t('auth.changePassword.hint') : undefined}
                      name={name}
                      type="password"
                      autoComplete={autoComplete}
                      value={field.state.value}
                      onValueChange={field.handleChange}
                      onBlur={field.handleBlur}
                      errors={field.state.meta.errors}
                    />
                  )}
                </form.Field>
              ))}
              <Button type="submit" className="w-full" disabled={save.isPending}>
                {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
                {t('auth.changePassword.submit')}
              </Button>
              {user.mustChangePassword ? (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={logout.isPending}
                  onClick={() => logout.mutate()}
                >
                  {t('auth.logout')}
                </Button>
              ) : (
                <Button variant="ghost" asChild>
                  <Link to={homePath(user)}>{t('common.cancel')}</Link>
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
