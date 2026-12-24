import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { charitiesKey } from '@/charities/api'
import { FormDialog } from '@/components/form-dialog'
import { FormField } from '@/components/form-field'
import { api } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { sendOnce } from '@/lib/send-once'
import { NEW_USER_FIELDS } from './new-user-fields'
import { emptyUser, newUserSchema, type NewUserValues } from './schemas'

/** Creates an employee account in a charity (FR-B4). */
export function AddEmployeeDialog({
  charityId,
  onClose,
}: {
  charityId: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const add = useAction({
    run: (values: NewUserValues) => api.post(`/charities/${charityId}/users`, values),
    refresh: charitiesKey,
    done: 'users.add.done',
    onDone: onClose,
  })
  const form = useForm({
    defaultValues: emptyUser,
    validators: { onSubmit: newUserSchema },
    onSubmit: sendOnce((value) => add.mutateAsync(value)),
  })

  return (
    <FormDialog
      title={t('users.add.title')}
      description={t('users.add.text')}
      submit={t('users.add.submit')}
      pending={add.isPending}
      onSubmit={() => void form.handleSubmit()}
      onClose={onClose}
    >
      {NEW_USER_FIELDS.map(({ name, ...input }) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <FormField
              autoComplete="off"
              spellCheck={false}
              {...input}
              label={t(`users.form.${name}`)}
              hint={'hint' in input ? t(input.hint) : undefined}
              required
              name={name}
              value={field.state.value}
              onValueChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>
      ))}
    </FormDialog>
  )
}
