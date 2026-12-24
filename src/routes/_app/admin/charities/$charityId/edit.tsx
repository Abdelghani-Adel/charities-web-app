import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Check, Loader2, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { charitiesKey, charityQuery, type Charity } from '@/charities/api'
import { CHARITY_FIELDS } from '@/charities/charity-fields'
import { charitySchema, type CharityValues } from '@/charities/schemas'
import { FormField } from '@/components/form-field'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { UnsavedGuard } from '@/components/unsaved-guard'
import { api } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { submitAndShowErrors } from '@/lib/focus-invalid'
import { listsQuery } from '@/lists/api'
import { sendOnce } from '@/lib/send-once'
import { DistrictField } from '@/lists/district-field'

export const Route = createFileRoute('/_app/admin/charities/$charityId/edit')({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(charityQuery(params.charityId)),
      context.queryClient.ensureQueryData(listsQuery),
    ]),
  component: EditCharityPage,
})

const toValues = (c: Charity): CharityValues => ({
  nameAr: c.nameAr,
  nameEn: c.nameEn ?? '',
  licenseNumber: c.licenseNumber,
  phone: c.phone ?? '',
  email: c.email ?? '',
  districtId: c.district?.id ?? '',
  address: c.address ?? '',
})

function EditCharityPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { charityId } = Route.useParams()
  const { data: charity } = useSuspenseQuery(charityQuery(charityId))
  const detail = { to: '/admin/charities/$charityId', params: { charityId } } as const

  const save = useMutation({
    mutationFn: (values: CharityValues) => api.patch(`/charities/${charityId}`, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: charitiesKey })
      toast.success(t('charities.updated'))
      await navigate(detail)
    },
  })

  const form = useForm({
    defaultValues: toValues(charity),
    validators: { onSubmit: charitySchema },
    // The failure is shown from save.error
    onSubmit: sendOnce((value) => save.mutateAsync(value)),
  })

  return (
    <>
      <UnsavedGuard changed={() => !form.state.isDefaultValue} />
      <PageHeader title={t('charities.form.editTitle')} back={detail} />
      <form
        noValidate
        className="flex flex-col gap-4 shell:gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          void submitAndShowErrors(e.currentTarget, () => form.handleSubmit())
        }}
      >
        <Card>
          <CardContent className="grid gap-4 shell:grid-cols-2">
            {CHARITY_FIELDS.map(({ name, hint, wide, ...input }) => (
              <form.Field key={name} name={name}>
                {(field) =>
                  name === 'districtId' ? (
                    <DistrictField
                      initial={charity.district ? [charity.district.id] : []}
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
        {save.error && (
          <Alert variant="danger">
            <TriangleAlert />
            <AlertDescription>{t(errorKey(save.error))}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check />}
            {t('common.save')}
          </Button>
          <Button variant="outline" asChild>
            <Link {...detail}>{t('common.cancel')}</Link>
          </Button>
        </div>
      </form>
    </>
  )
}
