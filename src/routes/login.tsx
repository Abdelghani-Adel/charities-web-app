import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { Check, Heart, Loader2, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { homePath, landingPath } from '@/auth/access'
import { forgetUser, loadUser, login } from '@/auth/session'
import { FormField } from '@/components/form-field'
import { LanguageSwitch } from '@/components/language-switch'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { errorKey } from '@/lib/error-key'

const loginSchema = z.object({
  username: z.string().trim().min(1, 'validation.usernameRequired'),
  password: z.string().min(1, 'validation.passwordRequired'),
})

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ redirect: z.string().optional().catch(undefined) }),
  beforeLoad: async ({ context }) => {
    const user = await loadUser(context.queryClient)
    if (user) throw redirect({ to: homePath(user), replace: true })
  },
  component: LoginPage,
})

function LoginPage() {
  const { t } = useTranslation()
  const points = t('login.points', { returnObjects: true }) as string[]
  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr] shell:grid-cols-2 shell:grid-rows-1">
      <section className="flex flex-col justify-center gap-3 bg-sidebar bg-[radial-gradient(120%_80%_at_50%_0%,var(--sidebar-accent),transparent)] p-6 text-sidebar-foreground shell:order-last shell:gap-5 shell:p-16">
        <span className="flex w-max rounded-xl bg-sidebar-primary p-3 text-white shell:rounded-2xl shell:p-4">
          <Heart className="size-7 shell:size-10" aria-hidden />
        </span>
        <p className="text-3xl font-bold text-white shell:text-[40px]">{t('app.name')}</p>
        <p className="shell:text-lg">{t('login.pitch')}</p>
        <ul className="hidden max-w-lg flex-col gap-3 border-t border-sidebar-border pt-6 shell:flex">
          {points.map((point) => (
            <li key={point} className="flex items-center gap-3">
              <span className="rounded-full bg-sidebar-accent p-1 text-sidebar-ring">
                <Check className="size-3.5" aria-hidden />
              </span>
              {point}
            </li>
          ))}
        </ul>
      </section>
      <main className="flex flex-col items-center gap-6 p-4 shell:p-8">
        <LanguageSwitch className="self-end" />
        <div className="flex w-full flex-1 items-start justify-center shell:items-center">
          <LoginCard />
        </div>
      </main>
    </div>
  )
}

function LoginCard() {
  const { t } = useTranslation()
  const router = useRouter()
  const { queryClient } = Route.useRouteContext()
  const search = Route.useSearch()

  const signIn = useMutation({
    mutationFn: async (values: z.infer<typeof loginSchema>) => {
      await login(values)
      forgetUser(queryClient)
      return loadUser(queryClient)
    },
    // The app's guard sends users with a temporary password on to change it
    onSuccess: (user) => {
      if (user) router.history.replace(landingPath(user, search.redirect))
    },
  })

  const form = useForm({
    defaultValues: { username: '', password: '' },
    validators: { onSubmit: loginSchema },
    onSubmit: ({ value }) =>
      // The failure is shown from signIn.error
      signIn.mutateAsync({ ...value, username: value.username.trim() }).catch(() => undefined),
  })

  return (
    <Card className="w-full max-w-110 shadow-lg shadow-foreground/5">
      <CardContent>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-bold">{t('login.title')}</h1>
            <p className="text-muted-foreground">{t('login.intro')}</p>
          </div>
          {signIn.error && (
            <Alert variant="danger">
              <TriangleAlert />
              <AlertDescription>{t(errorKey(signIn.error))}</AlertDescription>
            </Alert>
          )}
          <form.Field name="username">
            {(field) => (
              <FormField
                label={t('login.username')}
                name={field.name}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <form.Field name="password">
            {(field) => (
              <FormField
                label={t('login.password')}
                name={field.name}
                type="password"
                autoComplete="current-password"
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <Button type="submit" size="lg" className="w-full" disabled={signIn.isPending}>
            {signIn.isPending && <Loader2 className="animate-spin" aria-hidden />}
            {t('login.submit')}
          </Button>
          <p className="text-xs text-muted-foreground">{t('login.help')}</p>
        </form>
      </CardContent>
    </Card>
  )
}
