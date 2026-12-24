import { useForm } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { charitiesKey } from '@/charities/api'
import { FieldFrame } from '@/components/field-frame'
import { FormDialog } from '@/components/form-dialog'
import { FormField } from '@/components/form-field'
import { NativeSelect } from '@/components/ui/native-select'
import { registryKey } from '@/indigents/api'
import { api } from '@/lib/api'
import { optionalText, requiredText } from '@/lib/fields'
import { sendOnce } from '@/lib/send-once'
import { toLatinDigits } from '@/lib/text'
import { useAction } from '@/lib/use-action'
import {
  type AidCategory,
  LIST_PATH,
  type ListItem,
  type ListKey,
  listsKey,
  UNIT_TYPES,
  type UnitType,
} from './api'

const schema = z.object({
  nameAr: requiredText(100),
  nameEn: optionalText(100),
  isActive: z.boolean(),
  unitType: z.enum(UNIT_TYPES),
  days: requiredText(10).refine((v) => {
    const days = Number(toLatinDigits(v))
    return !v || (Number.isInteger(days) && days >= 0 && days <= 3650)
  }, 'validation.days'),
})

/** Adds an entry to a list, or changes one. */
export function ListItemDialog({
  list,
  item,
  onClose,
}: {
  list: ListKey
  /** The entry to change; adds a new one when left out */
  item?: ListItem | AidCategory
  onClose: () => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const isAid = list === 'aidCategories'
  const aid = item && 'unitType' in item ? item : undefined
  // Correcting aid already recorded would read its value in the new unit
  const unitFixed = !!aid?.uses?.aid
  const save = useAction({
    run: async ({ days, unitType, ...values }: z.infer<typeof schema>) => {
      const body = isAid
        ? { ...values, unitType, duplicateWindowDays: Number(toLatinDigits(days)) }
        : values
      const path = `/lists/${LIST_PATH[list]}`
      await (item ? api.put(`${path}/${item.id}`, body) : api.post(path, body))
      // People and charities show these names
      void queryClient.invalidateQueries({ queryKey: registryKey })
      void queryClient.invalidateQueries({ queryKey: charitiesKey })
    },
    refresh: listsKey,
    done: item ? 'lists.saved' : 'lists.added',
    onDone: onClose,
  })
  const form = useForm({
    defaultValues: {
      nameAr: item?.nameAr ?? '',
      nameEn: item?.nameEn ?? '',
      isActive: item?.isActive ?? true,
      unitType: aid?.unitType ?? ('money' as UnitType),
      days: String(aid?.duplicateWindowDays ?? 30),
    },
    validators: { onSubmit: schema },
    onSubmit: sendOnce((value) => save.mutateAsync(value)),
  })

  return (
    <FormDialog
      title={t(item ? 'lists.edit' : `lists.${list}.add`)}
      description={t(item ? 'lists.editText' : 'lists.addText')}
      submit={t(item ? 'common.save' : 'lists.addSubmit')}
      pending={save.isPending}
      onSubmit={() => void form.handleSubmit()}
      onClose={onClose}
    >
      {(['nameAr', 'nameEn'] as const).map((name) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <FormField
              label={t(`lists.columns.${name}`)}
              required={name === 'nameAr'}
              name={name}
              autoComplete="off"
              value={field.state.value}
              onValueChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>
      ))}
      {isAid && (
        <>
          <form.Field name="unitType">
            {(field) => (
              <FieldFrame
                label={t('lists.columns.unitType')}
                hint={unitFixed ? t('lists.unitFixed') : undefined}
                required
              >
                {(control) => (
                  <NativeSelect
                    {...control}
                    name="unitType"
                    disabled={unitFixed}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value as UnitType)}
                  >
                    {UNIT_TYPES.map((unit) => (
                      <option key={unit} value={unit}>
                        {t(`lists.unit.${unit}`)}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </FieldFrame>
            )}
          </form.Field>
          <form.Field name="days">
            {(field) => (
              <FormField
                label={t('lists.columns.days')}
                hint={t('lists.daysHint')}
                required
                name="days"
                inputMode="numeric"
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
        </>
      )}
      {item && (
        <form.Field name="isActive">
          {(field) => (
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 accent-primary"
                checked={field.state.value}
                onChange={(e) => field.handleChange(e.target.checked)}
              />
              <span>
                {t('lists.offeredInForms')}
                <span className="block text-xs text-muted-foreground">{t('lists.offHint')}</span>
              </span>
            </label>
          )}
        </form.Field>
      )}
    </FormDialog>
  )
}
