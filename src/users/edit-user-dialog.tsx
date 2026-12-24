import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import type { QueryKey } from '@tanstack/react-query'
import { FormDialog } from '@/components/form-dialog'
import { FormField } from '@/components/form-field'
import { api } from '@/lib/api'
import { sendOnce } from '@/lib/send-once'
import { useAction } from '@/lib/use-action'
import { editUserSchema, type EditUserValues } from './schemas'

const FIELDS = [{ name: 'fullName' }, { name: 'phone', type: 'tel' }] as const

/** Corrects a charity user's name or phone. The username never changes. */
export function EditUserDialog({
  user,
  refresh,
  onClose,
}: {
  user: { id: string; fullName: string; username: string; phone: string | null }
  /** Query to refresh afterwards */
  refresh: QueryKey
  onClose: () => void
}) {
  const { t } = useTranslation()
  const save = useAction({
    run: (values: EditUserValues) => api.patch(`/users/${user.id}`, values),
    refresh,
    done: 'users.edit.done',
    onDone: onClose,
  })
  const form = useForm({
    defaultValues: { fullName: user.fullName, phone: user.phone ?? '' },
    validators: { onSubmit: editUserSchema },
    onSubmit: sendOnce((value) => save.mutateAsync(value)),
  })

  return (
    <FormDialog
      title={t('users.edit.title')}
      description={<bdi>{user.username}</bdi>}
      submit={t('common.save')}
      pending={save.isPending}
      onSubmit={() => void form.handleSubmit()}
      onClose={onClose}
    >
      {FIELDS.map(({ name, ...input }) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <FormField
              {...input}
              label={t(`users.form.${name}`)}
              required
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
    </FormDialog>
  )
}
