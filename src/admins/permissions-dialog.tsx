import type { QueryKey } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FormDialog } from '@/components/form-dialog'
import { api } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { Grantable } from './api'
import { PermissionChecks } from './permission-checks'

/** Chooses what one admin, or one employee of a charity, may do. */
export function PermissionsDialog({
  user,
  path,
  options,
  refresh,
  onClose,
}: {
  user: { fullName: string; permissions: Grantable[] }
  /** Where to send the choice */
  path: string
  options: readonly Grantable[]
  /** Query to refresh afterwards */
  refresh: QueryKey
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [permissions, setPermissions] = useState(user.permissions)
  const save = useAction({
    run: () => api.put(path, { permissions }),
    refresh,
    done: 'admins.saved',
    onDone: onClose,
  })
  return (
    <FormDialog
      title={t('admins.edit', { name: user.fullName })}
      description={t('admins.editText')}
      submit={t('common.save')}
      pending={save.isPending}
      onSubmit={() => save.mutate()}
      onClose={onClose}
    >
      <PermissionChecks options={options} value={permissions} onValueChange={setPermissions} />
    </FormDialog>
  )
}
