import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { Link, type LinkProps, useNavigate } from '@tanstack/react-router'
import { Check, Info, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { VisibilityChoice } from '@/aid/aid-fields'
import { aidKey } from '@/aid/api'
import { today } from '@/aid/schemas'
import { FieldFrame } from '@/components/field-frame'
import { FormError } from '@/components/form-error'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import { UnsavedGuard } from '@/components/unsaved-guard'
import { api } from '@/lib/api'
import { submitAndShowErrors } from '@/lib/focus-invalid'
import { localName } from '@/lib/local-name'
import { sendOnce } from '@/lib/send-once'
import { toNumber } from '@/lib/text'
import { listsQuery, offered } from '@/lists/api'
import type { Distribution, DistributionBody } from './api'
import { distributionSchema, type DistributionValues } from './schemas'

/** Prepares a distribution, or changes one. */
export function DistributionForm({ item, back }: { item?: Distribution; back: LinkProps }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: lists } = useSuspenseQuery(listsQuery)
  /** What people already received carries these */
  const fixed = !!item?.received
  const save = useMutation({
    mutationFn: async (values: DistributionValues) => {
      const body: DistributionBody = {
        ...values,
        value: toNumber(values.value),
        stock: values.stock ? toNumber(values.stock) : null,
      }
      if (!item) return (await api.post<{ id: string }>('/distributions', body)).id
      await api.put(`/distributions/${item.id}`, body)
      return item.id
    },
    onSuccess: async (distributionId) => {
      await queryClient.invalidateQueries({ queryKey: aidKey })
      toast.success(t(item ? 'distributions.edit.done' : 'distributions.new.done'))
      await navigate({
        to: item
          ? '/charity/distributions/$distributionId'
          : '/charity/distributions/$distributionId/people',
        params: { distributionId },
        // Going back must not offer to create it again
        replace: true,
      })
    },
  })
  const form = useForm({
    defaultValues: {
      name: item?.name ?? '',
      date: item?.date ?? today(),
      place: item?.place ?? '',
      categoryId: item?.categoryId ?? '',
      value: item ? String(item.value) : '',
      stock: item?.stock == null ? '' : String(item.stock),
      description: item?.description ?? '',
      visibility: item?.visibility ?? 'public',
    } as DistributionValues,
    validators: { onSubmit: distributionSchema },
    onSubmit: sendOnce((value) => save.mutateAsync(value)),
  })

  return (
    <Card>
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
          {fixed && (
            <Alert variant="info" className="shell:col-span-2">
              <Info />
              <AlertDescription>{t('distributions.edit.fixed')}</AlertDescription>
            </Alert>
          )}
          <form.Field name="name">
            {(field) => (
              <FormField
                label={t('distributions.fields.name')}
                hint={t('distributions.new.nameHint')}
                name="name"
                required
                maxLength={120}
                autoComplete="off"
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <form.Field name="date">
            {(field) => (
              <FormField
                label={t('distributions.fields.date')}
                hint={t('distributions.new.dateHint')}
                name="date"
                type="date"
                required
                disabled={fixed}
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <form.Field name="categoryId">
            {(field) => (
              <FieldFrame
                label={t('aid.fields.category')}
                required
                errors={field.state.meta.errors}
              >
                {(control) => (
                  <NativeSelect
                    {...control}
                    name="categoryId"
                    disabled={fixed}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  >
                    <option value="">{t('aid.form.chooseCategory')}</option>
                    {offered(lists.aidCategories, [item?.categoryId ?? '']).map((category) => (
                      <option key={category.id} value={category.id}>
                        {localName(category)}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </FieldFrame>
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <FormField
                label={t('aid.form.description')}
                hint={t('aid.form.descriptionHint')}
                name="description"
                maxLength={300}
                autoComplete="off"
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <form.Subscribe selector={(s) => s.values.categoryId}>
            {(categoryId) => {
              const category = lists.aidCategories.find((one) => one.id === categoryId)
              return (
                <form.Field name="value">
                  {(field) => (
                    <FormField
                      label={t(`aid.form.value.${category?.unitType ?? 'any'}`)}
                      name="value"
                      inputMode="decimal"
                      required
                      disabled={fixed}
                      autoComplete="off"
                      value={field.state.value}
                      onValueChange={field.handleChange}
                      onBlur={field.handleBlur}
                      errors={field.state.meta.errors}
                    />
                  )}
                </form.Field>
              )
            }}
          </form.Subscribe>
          <form.Field name="stock">
            {(field) => (
              <FormField
                label={t('distributions.fields.stock')}
                hint={t('distributions.new.stockHint')}
                name="stock"
                inputMode="decimal"
                autoComplete="off"
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <form.Field name="place">
            {(field) => (
              <FormField
                label={t('distributions.fields.place')}
                name="place"
                fieldClassName="shell:col-span-2"
                maxLength={200}
                autoComplete="off"
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          <form.Field name="visibility">
            {(field) => (
              <VisibilityChoice
                value={field.state.value}
                onValueChange={field.handleChange}
                disabled={fixed}
              />
            )}
          </form.Field>
          <div className="flex flex-col gap-4 shell:col-span-2">
            <FormError error={save.error} />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check />}
                {t(item ? 'common.save' : 'distributions.new.submit')}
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
