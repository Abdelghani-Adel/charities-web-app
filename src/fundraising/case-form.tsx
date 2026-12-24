import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, type LinkProps, useNavigate } from '@tanstack/react-router'
import { Check, Heart, Info, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { today } from '@/aid/schemas'
import { FieldFrame } from '@/components/field-frame'
import { FormError } from '@/components/form-error'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { UnsavedGuard } from '@/components/unsaved-guard'
import { api } from '@/lib/api'
import { submitAndShowErrors } from '@/lib/focus-invalid'
import { toNumber } from '@/lib/text'
import { sendOnce } from '@/lib/send-once'
import { CASE_TYPES, type CaseDetails, fundraisingKey } from './api'
import { caseSchema, type CaseValues } from './schemas'

/** Opens a case for a person, or changes one (FR-F1). */
export function CaseForm({
  person,
  item,
  back,
}: {
  person: { id: string; fullName: string; nationalId: string }
  /** The case to change */
  item?: CaseDetails
  back: LinkProps
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: async (values: CaseValues) => {
      const body = {
        ...values,
        targetAmount: toNumber(values.targetAmount),
        deadline: values.deadline || null,
      }
      if (!item)
        return (await api.post<{ id: string }>('/fundraising', { ...body, indigentId: person.id }))
          .id
      await api.put(`/fundraising/${item.id}`, body)
      return item.id
    },
    onSuccess: async (caseId) => {
      await queryClient.invalidateQueries({ queryKey: fundraisingKey })
      toast.success(t(item ? 'fundraising.edit.done' : 'fundraising.new.done'))
      await navigate({ to: '/charity/fundraising/$caseId', params: { caseId } })
    },
  })
  const deadline = item?.deadline ?? ''
  const form = useForm({
    defaultValues: {
      title: item?.title ?? '',
      caseType: item?.caseType ?? '',
      targetAmount: item ? String(item.targetAmount) : '',
      deadline,
      description: item?.description ?? '',
    } as CaseValues,
    validators: { onSubmit: caseSchema(deadline) },
    onSubmit: sendOnce((value) => save.mutateAsync(value)),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{person.fullName}</CardTitle>
        <p className="text-xs text-muted-foreground">{person.nationalId}</p>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="grid items-start gap-4 shell:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            void submitAndShowErrors(e.currentTarget, () => form.handleSubmit())
          }}
        >
          <UnsavedGuard changed={() => !form.state.isDefaultValue} />
          <form.Field name="title">
            {(field) => (
              <FormField
                label={t('fundraising.fields.title')}
                hint={t('fundraising.new.titleHint')}
                name="title"
                required
                maxLength={120}
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <form.Field name="caseType">
            {(field) => (
              <FieldFrame
                label={t('fundraising.fields.caseType')}
                required
                errors={field.state.meta.errors}
              >
                {(control) => (
                  <NativeSelect
                    {...control}
                    name="caseType"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  >
                    <option value="">{t('fundraising.new.chooseType')}</option>
                    {CASE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {t(`fundraising.type.${type}`)}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </FieldFrame>
            )}
          </form.Field>
          <form.Field name="targetAmount">
            {(field) => (
              <FormField
                label={t('fundraising.fields.targetAmount')}
                name="targetAmount"
                inputMode="decimal"
                required
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <form.Field name="deadline">
            {(field) => (
              <FormField
                label={t('fundraising.fields.deadlineOptional')}
                name="deadline"
                type="date"
                min={today()}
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
                label={t('fundraising.fields.description')}
                hint={t('fundraising.new.descriptionHint')}
                required
                className="shell:col-span-2"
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
          <div className="flex flex-col gap-4 shell:col-span-2">
            <Alert variant="info">
              <Info />
              <AlertDescription>{t('fundraising.new.visible')}</AlertDescription>
            </Alert>
            <FormError error={save.error} />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : item ? (
                  <Check />
                ) : (
                  <Heart />
                )}
                {t(item ? 'common.save' : 'fundraising.new.submit')}
              </Button>
              <Button variant="outline" asChild>
                <Link {...back}>{t('common.cancel')}</Link>
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
