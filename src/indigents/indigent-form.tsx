import { useForm } from '@tanstack/react-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { Check, Loader2, TriangleAlert } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { FieldFrame } from '@/components/field-frame'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { errorKey } from '@/lib/error-key'
import { formatDay } from '@/lib/format'
import { readNationalId } from '@/lib/national-id'
import { DistrictField } from '@/lists/district-field'
import { TypesField } from '@/lists/types-field'
import { type IndigentBody, MARITAL_STATUSES, registryKey } from './api'
import { indigentSchema, type IndigentValues, toBody } from './schemas'

type TextName = Exclude<keyof IndigentValues, 'consentGiven' | 'maritalStatus' | 'districtId' | 'typeIds'>

interface TextInput {
  name: TextName
  required?: boolean
  type?: 'tel'
  inputMode?: 'numeric' | 'decimal'
  hint?: string
  suggestions?: readonly string[]
}

const PERSON: readonly TextInput[] = [
  { name: 'fullName', required: true },
  { name: 'nationalId', required: true, inputMode: 'numeric', hint: 'indigents.form.nationalIdHint' },
  { name: 'phone', required: true, type: 'tel' },
  { name: 'otherPhone', type: 'tel' },
]

const SITUATION: readonly TextInput[] = [
  { name: 'address' },
  { name: 'dependentsCount', inputMode: 'numeric' },
  { name: 'occupation' },
  { name: 'monthlyIncome', inputMode: 'decimal' },
  { name: 'healthConditions', suggestions: ['سليم', 'مرض مزمن', 'إعاقة', 'يحتاج جراحة'] },
]

/** A person's details, for a charity's request, its correction, and a direct add. */
export function IndigentForm<T>({
  defaultValues,
  submit,
  save,
  onSaved,
  cancel,
}: {
  defaultValues: IndigentValues
  /** Label of the submit button */
  submit: string
  save: (body: IndigentBody) => Promise<T>
  onSaved: (result: T) => void | Promise<void>
  cancel: LinkProps
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const consentId = useId()
  const saving = useMutation({
    mutationFn: save,
    onSuccess: async (result) => {
      await onSaved(result)
      await queryClient.invalidateQueries({ queryKey: registryKey })
    },
  })
  const form = useForm({
    defaultValues,
    validators: { onSubmit: indigentSchema },
    // The failure is shown from saving.error
    onSubmit: ({ value }) => saving.mutateAsync(toBody(value)).catch(() => undefined),
  })

  const textField = ({ name, hint, ...input }: TextInput) => (
    <form.Field key={name} name={name}>
      {(field) => (
        <FormField
          {...input}
          label={t(`indigents.form.${name}`)}
          hint={hint && t(hint)}
          name={name}
          autoComplete="off"
          value={field.state.value}
          onValueChange={field.handleChange}
          onBlur={field.handleBlur}
          errors={field.state.meta.errors}
        />
      )}
    </form.Field>
  )

  return (
    <form
      noValidate
      className="flex flex-col gap-4 shell:gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>{t('indigents.form.person')}</CardTitle>
        </CardHeader>
        <CardContent className="grid items-start gap-4 shell:grid-cols-2">
          {PERSON.map(textField)}
          <form.Subscribe selector={(s) => s.values.nationalId}>
            {(id) => {
              const read = readNationalId(id)
              return (
                <>
                  <FormField
                    label={t('indigents.fields.birthDate')}
                    value={read ? formatDay(read.birthDate) : ''}
                    onValueChange={() => undefined}
                    readOnly
                    tabIndex={-1}
                    className="bg-muted"
                  />
                  <FormField
                    label={t('indigents.fields.gender')}
                    value={read ? t(`indigents.gender.${read.gender}`) : ''}
                    onValueChange={() => undefined}
                    readOnly
                    tabIndex={-1}
                    className="bg-muted"
                  />
                </>
              )
            }}
          </form.Subscribe>
          <form.Field name="maritalStatus">
            {(field) => (
              <FieldFrame label={t('indigents.fields.maritalStatus')}>
                {(control) => (
                  <NativeSelect
                    {...control}
                    name="maritalStatus"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  >
                    <option value="">{t('common.notSet')}</option>
                    {MARITAL_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {t(`indigents.marital.${status}`)}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </FieldFrame>
            )}
          </form.Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('indigents.form.situation')}</CardTitle>
        </CardHeader>
        <CardContent className="grid items-start gap-4 shell:grid-cols-2">
          <form.Field name="typeIds">
            {(field) => (
              <div className="shell:col-span-2">
                <TypesField
                  initial={defaultValues.typeIds}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                  errors={field.state.meta.errors}
                />
              </div>
            )}
          </form.Field>
          <form.Field name="districtId">
            {(field) => (
              <DistrictField
                initial={defaultValues.districtId}
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
          {SITUATION.map(textField)}
          <form.Field name="needsDescription">
            {(field) => (
              <FieldFrame
                label={t('indigents.fields.needsDescription')}
                errors={field.state.meta.errors}
                className="shell:col-span-2"
              >
                {(control) => (
                  <Textarea
                    {...control}
                    name="needsDescription"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                )}
              </FieldFrame>
            )}
          </form.Field>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <form.Field name="consentGiven">
            {(field) => {
              const error = field.state.meta.errors.find((e) => e?.message)?.message
              return (
                <div className="flex flex-col gap-2">
                  <label htmlFor={consentId} className="flex items-start gap-3">
                    <input
                      id={consentId}
                      type="checkbox"
                      className="mt-1 size-4 shrink-0 accent-primary"
                      checked={field.state.value}
                      onChange={(e) => field.handleChange(e.target.checked)}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${consentId}-note` : undefined}
                    />
                    <span>{t('indigents.form.consent')}</span>
                  </label>
                  {error && (
                    <p
                      id={`${consentId}-note`}
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {t(error)}
                    </p>
                  )}
                </div>
              )
            }}
          </form.Field>
        </CardContent>
      </Card>
      {saving.error && (
        <Alert variant="danger">
          <TriangleAlert />
          <AlertDescription>{t(errorKey(saving.error))}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={saving.isPending}>
          {saving.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check />}
          {submit}
        </Button>
        <Button variant="outline" asChild>
          <Link {...cancel}>{t('common.cancel')}</Link>
        </Button>
      </div>
    </form>
  )
}
