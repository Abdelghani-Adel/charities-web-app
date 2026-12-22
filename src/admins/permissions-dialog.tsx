import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FormDialog } from '@/components/form-dialog'
import { api } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { type Admin, adminsKey } from './api'
import { PermissionChecks } from './permission-checks'

export function PermissionsDialog({ admin, onClose }: { admin: Admin; onClose: () => void }) {
  const { t } = useTranslation()
  const [permissions, setPermissions] = useState(admin.permissions)
  const save = useAction({
    run: () => api.put(`/admins/${admin.id}/permissions`, { permissions }),
    refresh: adminsKey,
    done: 'admins.saved',
    onDone: onClose,
  })
  return (
    <FormDialog
      title={t('admins.edit', { name: admin.fullName })}
      description={t('admins.editText')}
      submit={t('common.save')}
      pending={save.isPending}
      onSubmit={() => save.mutate()}
      onClose={onClose}
    >
      <PermissionChecks value={permissions} onValueChange={setPermissions} />
    </FormDialog>
  )
}
