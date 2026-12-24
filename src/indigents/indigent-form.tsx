import { useForm } from '@tanstack/react-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
import { Check, Loader2, TriangleAlert } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { areaOf } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { FieldFrame } from '@/components/field-frame'
import { FormField } from '@/components/form-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { UnsavedGuard } from '@/components/unsaved-guard'
import { errorKey } from '@/lib/error-key'
import { submitAndShowErrors } from '@/lib/focus-invalid'
import { formatDay } from '@/lib/format'
import { type ApiError, hasCode } from '@/lib/api'
import { localName } from '@/lib/local-name'
import { cleanNationalId, readNationalId } from '@/lib/national-id'
import { DistrictField } from '@/lists/district-field'
import { TypesField } from '@/lists/types-field'
import { sendOnce } from '@/lib/send-once'
import {
  type EditRequest,
  type Indigent,
  INDIGENT_STATUSES,
  lookupQuery,
  type IndigentBody,
  type IndigentChanges,
  MARITAL_STATUSES,
  registryKey,
} from './api'
import {
  editSchema,
  indigentSchema,
  type IndigentValues,
  sameValue,
  toBody,
  toChanges,
  toEditValues,
} from './schemas'

type TextName = Exclude<
  keyof IndigentValues,
  'consentGiven' | 'maritalStatus' | 'districtId' | 'typeIds' | 'status' | 'reason'
>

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

const CHANGED = 'border-warning bg-warning-soft'

function usePersonForm({
  defaultValues,
  schema,
  onSubmit,
  onChange,
}: {
  defaultValues: IndigentValues
  schema: typeof indigentSchema | ReturnType<typeof editSchema>
  onSubmit: (values: IndigentValues) => unknown
  onChange?: () => void
}) {
  return useForm({
    defaultValues,
    listeners: { onChange },
    validators: { onSubmit: schema },
    onSubmit: sendOnce(onSubmit),
  })
}
type PersonForm = ReturnType<typeof usePersonForm>

/** What an edit adds to the fields */
interface EditExtras {
  /** For a changed field, the text that says what it was */
  was: (name: keyof IndigentValues, value: IndigentValues[keyof IndigentValues]) => string | undefined
  /** Only the platform corrects a National ID */
  idLocked: boolean
  /** On record today, offered even when switched off since */
  districtId: string
  typeIds: string[]
}

function PersonFields({ form, edit }: { form: PersonForm; edit?: EditExtras }) {
  const { t } = useTranslation()
  const { defaultValues } = form.options
  const textField = ({ name, hint, ...input }: TextInput) => {
    const locked = name === 'nationalId' && edit?.idLocked
    return (
      <form.Field key={name} name={name}>
        {(field) => {
          const was = edit?.was(name, field.state.value)
          return (
            <FormField
              {...input}
              // Someone imported without a phone may stay without one
              required={input.required && (!edit || !!defaultValues?.[name])}
              label={t(`indigents.form.${name}`)}
              hint={was ?? (locked ? t('edit.idLocked') : hint && t(hint))}
              name={name}
              autoComplete="off"
              readOnly={locked}
              className={locked ? 'bg-muted' : was && CHANGED}
              value={field.state.value}
              onValueChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )
        }}
      </form.Field>
    )
  }

  return (
    <>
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
              <FieldFrame
                label={t('indigents.fields.maritalStatus')}
                hint={edit?.was('maritalStatus', field.state.value)}
              >
                {(control) => (
                  <NativeSelect
                    {...control}
                    className={edit?.was('maritalStatus', field.state.value) && CHANGED}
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
          {edit && (
            <form.Field name="status">
              {(field) => (
                <FieldFrame
                  label={t('edit.status')}
                  hint={edit.was('status', field.state.value) ?? t('edit.statusHint')}
                >
                  {(control) => (
                    <NativeSelect
                      {...control}
                      className={edit.was('status', field.state.value) && CHANGED}
                      name="status"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    >
                      {INDIGENT_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {t(`indigents.status.${status}`)}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </FieldFrame>
              )}
            </form.Field>
          )}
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
                  initial={[...(defaultValues?.typeIds ?? []), ...(edit?.typeIds ?? [])]}
                  value={field.state.value}
                  onValueChange={field.handleChange}
                  errors={field.state.meta.errors}
                />
                {edit?.was('typeIds', field.state.value) && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {edit.was('typeIds', field.state.value)}
                  </p>
                )}
              </div>
            )}
          </form.Field>
          <form.Field name="districtId">
            {(field) => (
              <DistrictField
                initial={[defaultValues?.districtId ?? '', edit?.districtId ?? '']}
                hint={edit?.was('districtId', field.state.value)}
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
                hint={edit?.was('needsDescription', field.state.value)}
                errors={field.state.meta.errors}
                className="shell:col-span-2"
              >
                {(control) => (
                  <Textarea
                    {...control}
                    className={edit?.was('needsDescription', field.state.value) && CHANGED}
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
    </>
  )
}

/** The form around the fields: what went wrong, the save button and the way out. */
function PersonFormFrame({
  form,
  error,
  more,
  pending,
  submit,
  cancel,
  children,
}: {
  form: PersonForm
  /** i18n key */
  error: string | null
  /** After the error, such as a way on */
  more?: ReactNode
  pending: boolean
  submit: string
  cancel: LinkProps
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <form
      noValidate
      className="flex flex-col gap-4 shell:gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        void submitAndShowErrors(e.currentTarget, () => form.handleSubmit())
      }}
    >
      <UnsavedGuard changed={() => !form.state.isDefaultValue} />
      {children}
      {error && (
        <Alert variant="danger">
          <TriangleAlert />
          <AlertDescription>
            {t(error)} {more}
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check />}
          {submit}
        </Button>
        <Button variant="outline" asChild>
          <Link {...cancel}>{t('common.cancel')}</Link>
        </Button>
      </div>
    </form>
  )
}

const takenId = (error: unknown) =>
  hasCode(error, 'CONFLICT') &&
  !!((error as ApiError).details as { field?: string } | undefined)?.field?.startsWith('nationalId')

/** Leads to the person, or to the request about them, when the user may open it. */
function RegisteredLink({ nationalId }: { nationalId: string }) {
  const { t } = useTranslation()
  const area = areaOf(useUser())
  const { data: found } = useQuery(lookupQuery(nationalId))
  if (!found || found.result === 'none') return null
  if (found.result === 'found')
    return (
      <Link to={`/${area}/indigents/$indigentId`} params={{ indigentId: found.indigent.id }}>
        {t('search.open')}
      </Link>
    )
  if (!found.requestId) return null
  return (
    <Link
      to={area === 'admin' ? '/admin/inbox/$requestId' : '/charity/requests/$requestId'}
      params={{ requestId: found.requestId }}
    >
      {t('search.openRequest')}
    </Link>
  )
}

/** Saves, leaves the page, then refreshes the registry behind it. */
function useSaving<I, T>(save: (input: I) => Promise<T>, onSaved: (result: T) => void | Promise<void>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: async (result) => {
      await onSaved(result)
      await queryClient.invalidateQueries({ queryKey: registryKey })
    },
  })
}

/** A new person's details, for a charity's request, its correction, and a direct add. */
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
  const consentId = useId()
  const saving = useSaving(save, onSaved)
  const form = usePersonForm({
    defaultValues,
    schema: indigentSchema,
    // The failure is shown from saving.error
    onSubmit: (values) => saving.mutateAsync(toBody(values)).catch(() => undefined),
    // It was about what was sent, not about what is typed now
    onChange: () => saving.isError && saving.reset(),
  })
  const taken = takenId(saving.error) && saving.variables && cleanNationalId(saving.variables.nationalId)

  return (
    <PersonFormFrame
      form={form}
      error={saving.error && errorKey(saving.error)}
      more={taken && <RegisteredLink nationalId={taken} />}
      pending={saving.isPending}
      submit={submit}
      cancel={cancel}
    >
      <PersonFields form={form} />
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
    </PersonFormFrame>
  )
}

/**
 * Changes a registered person: a request with a reason from a charity, or at
 * once by a reviewer. Changed fields are marked with what they were.
 */
export function EditIndigentForm({
  person,
  request,
  direct = false,
  submit,
  save,
  onSaved,
  cancel,
}: {
  person: Indigent
  /** A returned request to complete */
  request?: EditRequest
  /** Without review, so without a reason */
  direct?: boolean
  submit: string
  save: (changes: IndigentChanges, reason: string) => Promise<unknown>
  onSaved: () => void | Promise<void>
  cancel: LinkProps
}) {
  const { t } = useTranslation()
  const [unchanged, setUnchanged] = useState(false)
  const before = toEditValues(person)
  const saving = useSaving(
    ({ changes, reason }: { changes: IndigentChanges; reason: string }) => save(changes, reason),
    onSaved,
  )
  const form = usePersonForm({
    defaultValues: toEditValues(person, request),
    schema: editSchema(before, !direct),
    onSubmit: (values) => {
      const changes = toChanges(values, person)
      const none = !Object.keys(changes).length
      setUnchanged(none)
      if (none) return
      return saving.mutateAsync({ changes, reason: values.reason }).catch(() => undefined)
    },
  })
  const nameOf: Partial<Record<keyof IndigentValues, string | null>> = {
    maritalStatus: person.maritalStatus && t(`indigents.marital.${person.maritalStatus}`),
    status: t(`indigents.status.${person.status}`),
    districtId: person.district && localName(person.district),
    typeIds: person.types.map(localName).join(t('common.comma')),
  }
  const extras: EditExtras = {
    was: (name, value) =>
      sameValue(value, before[name])
        ? undefined
        : t('edit.was', { value: (nameOf[name] ?? before[name]) || t('common.notSet') }),
    idLocked: !direct,
    districtId: before.districtId,
    typeIds: before.typeIds,
  }

  return (
    <PersonFormFrame
      form={form}
      error={unchanged ? 'validation.taken.noChanges' : saving.error && errorKey(saving.error)}
      pending={saving.isPending}
      submit={submit}
      cancel={cancel}
    >
      <PersonFields form={form} edit={extras} />
      {!direct && (
        <Card>
          <CardContent>
            <form.Field name="reason">
              {(field) => (
                <FieldFrame
                  label={t('edit.reason')}
                  hint={t('edit.reasonHint')}
                  required
                  errors={field.state.meta.errors}
                >
                  {(control) => (
                    <Textarea
                      {...control}
                      name="reason"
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
      )}
    </PersonFormFrame>
  )
}
