import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FormDialog } from '@/components/form-dialog'
import { FormField } from '@/components/form-field'
import { api, hasCode } from '@/lib/api'
import { errorKey } from '@/lib/error-key'
import { useAction } from '@/lib/use-action'
import { sendOnce } from '@/lib/send-once'
import { NEW_USER_FIELDS } from '@/users/new-user-fields'
import { emptyUser, newUserSchema, type NewUserValues } from '@/users/schemas'
import { ADMIN_GRANTABLE, adminsKey, type Grantable } from './api'
import { PermissionChecks } from './permission-checks'

/** Creates an admin with their permissions (FR-A2). */
export function AddAdminDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const [permissions, setPermissions] = useState<Grantable[]>([])
  const add = useAction({
    run: (values: NewUserValues) => api.post('/admins', { ...values, permissions }),
    refresh: adminsKey,
    done: 'admins.added',
    onDone: onClose,
  })
  const form = useForm({
    defaultValues: emptyUser,
    validators: { onSubmit: newUserSchema },
    onSubmit: sendOnce((value) => add.mutateAsync(value)),
  })
  return (
    <FormDialog
      title={t('admins.add')}
      description={t('admins.addText')}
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
              onValueChange={(text) => {
                field.handleChange(text)
                if (name === 'username' && add.isError) add.reset()
              }}
              onBlur={field.handleBlur}
              // Beside the field too: the toast is gone in seconds
              errors={
                name === 'username' && hasCode(add.error, 'CONFLICT')
                  ? [{ message: errorKey(add.error) }]
                  : field.state.meta.errors
              }
            />
          )}
        </form.Field>
      ))}
      <PermissionChecks
        options={ADMIN_GRANTABLE}
        value={permissions}
        onValueChange={setPermissions}
      />
    </FormDialog>
  )
}
