import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Check, Loader2, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { z } from 'zod'
import { charitiesKey } from '@/charities/api'
import { CHARITY_FIELDS } from '@/charities/charity-fields'
import { emptyCharity, newCharitySchema } from '@/charities/schemas'
import { FormField } from '@/components/form-field'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { UnsavedGuard } from '@/components/unsaved-guard'
import { api } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { submitAndShowErrors } from '@/lib/focus-invalid'
import { listsQuery } from '@/lists/api'
import { sendOnce } from '@/lib/send-once'
import { DistrictField } from '@/lists/district-field'

export const Route = createFileRoute('/_app/admin/charities/new')({
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: NewCharityPage,
})

type NewCharity = z.infer<typeof newCharitySchema>

const defaultValues: NewCharity = {
  ...emptyCharity,
  owner: { fullName: '', phone: '', username: '', password: '' },
}

const OWNER_FIELDS = [
  { name: 'owner.fullName', label: 'ownerName' },
  { name: 'owner.phone', label: 'ownerPhone', type: 'tel' },
  { name: 'owner.username', label: 'username', hint: 'usernameHint' },
  { name: 'owner.password', label: 'password', hint: 'passwordHint', type: 'password' },
] as const

function NewCharityPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const register = useMutation({
    mutationFn: (values: NewCharity) => api.post<{ id: string }>('/charities', values),
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries({ queryKey: charitiesKey })
      toast.success(t('charities.created'))
      await navigate({
        to: '/admin/charities/$charityId',
        params: { charityId: id },
        replace: true,
      })
    },
  })

  const form = useForm({
    defaultValues,
    validators: { onSubmit: newCharitySchema },
    // The failure is shown from register.error
    onSubmit: sendOnce((value) => register.mutateAsync(value)),
  })

  return (
    <>
      <UnsavedGuard changed={() => !form.state.isDefaultValue} />
      <PageHeader title={t('charities.form.newTitle')} back={{ to: '/admin/charities' }} />
      <form
        noValidate
        className="flex flex-col gap-4 shell:gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          void submitAndShowErrors(e.currentTarget, () => form.handleSubmit())
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>{t('charities.form.details')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 shell:grid-cols-2">
            {CHARITY_FIELDS.map(({ name, hint, wide, ...input }) => (
              <form.Field key={name} name={name}>
                {(field) =>
                  name === 'districtId' ? (
                    <DistrictField
                      initial={[]}
                      value={field.state.value}
                      onValueChange={field.handleChange}
                      onBlur={field.handleBlur}
                      errors={field.state.meta.errors}
                    />
                  ) : (
                    <FormField
                      {...input}
                      label={t(`charities.form.${name}`)}
                      hint={hint && t(hint)}
                      fieldClassName={wide ? 'shell:col-span-2' : undefined}
                      name={name}
                      autoComplete="off"
                      value={field.state.value}
                      onValueChange={field.handleChange}
                      onBlur={field.handleBlur}
                      errors={field.state.meta.errors}
                    />
                  )
                }
              </form.Field>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('charities.form.owner')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 shell:grid-cols-2">
            {OWNER_FIELDS.map(({ name, label, ...rest }) => (
              <form.Field key={name} name={name}>
                {(field) => (
                  <FormField
                    label={t(`charities.form.${label}`)}
                    hint={'hint' in rest ? t(`charities.form.${rest.hint}`) : undefined}
                    type={'type' in rest ? rest.type : 'text'}
                    required
                    name={name}
                    autoComplete={name === 'owner.password' ? 'new-password' : 'off'}
                    autoCapitalize={name === 'owner.username' ? 'none' : undefined}
                    spellCheck={false}
                    value={field.state.value}
                    onValueChange={field.handleChange}
                    onBlur={field.handleBlur}
                    errors={field.state.meta.errors}
                  />
                )}
              </form.Field>
            ))}
          </CardContent>
        </Card>
        {register.error && (
          <Alert variant="danger">
            <TriangleAlert />
            <AlertDescription>{t(errorKey(register.error))}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" disabled={register.isPending}>
            {register.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check />}
            {t('charities.form.submit')}
          </Button>
          <Button variant="outline" asChild>
            <Link to="/admin/charities">{t('common.cancel')}</Link>
          </Button>
        </div>
      </form>
    </>
  )
}
