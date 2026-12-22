import { useSuspenseQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FieldFrame } from '@/components/field-frame'
import { FormField } from '@/components/form-field'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { localName } from '@/lib/local-name'
import { listsQuery, offered } from '@/lists/api'
import { VISIBILITIES, type Visibility } from './api'
import { today } from './schemas'
import type { AidForm } from './use-aid-form'

/** What was given, when, and who may see it. Goes inside a two-column grid. */
export function AidFields({
  form,
  single = false,
}: {
  form: AidForm
  /** One saved record, not the same for several people */
  single?: boolean
}) {
  const { t } = useTranslation()
  const { data: lists } = useSuspenseQuery(listsQuery)
  return (
    <>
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
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              >
                <option value="">{t('aid.form.chooseCategory')}</option>
                {offered(lists.aidCategories, [form.options.defaultValues?.categoryId ?? '']).map((category) => (
                    <option key={category.id} value={category.id}>
                      {localName(category)}
                    </option>
                  ))}
              </NativeSelect>
            )}
          </FieldFrame>
        )}
      </form.Field>
      <form.Field name="aidDate">
        {(field) => (
          <FormField
            label={t('aid.fields.date')}
            required
            name="aidDate"
            type="date"
            max={today()}
            value={field.state.value}
            onValueChange={field.handleChange}
            onBlur={field.handleBlur}
            errors={field.state.meta.errors}
          />
        )}
      </form.Field>
      <form.Subscribe selector={(s) => s.values.categoryId}>
        {(categoryId) => {
          const category = lists.aidCategories.find((c) => c.id === categoryId)
          return (
            <form.Field name="value">
              {(field) => (
                <FormField
                  label={t(`aid.${single ? 'correct' : 'form'}.value.${category?.unitType ?? 'any'}`)}
                  hint={single ? undefined : t('aid.form.valueHint')}
                  required
                  name="value"
                  inputMode="decimal"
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
      <form.Field name="description">
        {(field) => (
          <FormField
            label={t('aid.form.description')}
            hint={t('aid.form.descriptionHint')}
            name="description"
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
          <VisibilityChoice value={field.state.value} onValueChange={field.handleChange} />
        )}
      </form.Field>
      <form.Field name="notes">
        {(field) => (
          <FieldFrame
            label={t('aid.fields.notes')}
            className="shell:col-span-2"
            errors={field.state.meta.errors}
          >
            {(control) => (
              <Textarea
                {...control}
                name="notes"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              />
            )}
          </FieldFrame>
        )}
      </form.Field>
    </>
  )
}

/** Public or private, with what each means. */
export function VisibilityChoice({
  value,
  onValueChange,
  disabled,
}: {
  value: Visibility
  onValueChange: (visibility: Visibility) => void
  disabled?: boolean
}) {
  const { t } = useTranslation()
  return (
    <fieldset className="shell:col-span-2" disabled={disabled}>
      <legend className="mb-2 text-sm leading-none font-medium">
        {t('aid.fields.visibility')}
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {VISIBILITIES.map((visibility) => (
          <label
            key={visibility}
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 has-checked:border-primary has-checked:bg-primary-soft"
          >
            <input
              type="radio"
              name="visibility"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              checked={value === visibility}
              onChange={() => onValueChange(visibility)}
            />
            <span>
              {t(`aid.visibility.${visibility}`)}
              <span className="block text-xs text-muted-foreground">
                {t(`aid.form.visibilityHint.${visibility}`)}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
