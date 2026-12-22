import { useTranslation } from 'react-i18next'
import { CheckGroup } from '@/components/check-group'
import { GRANTABLE, type Grantable, permissionKey } from './api'

export function PermissionChecks({
  value,
  onValueChange,
}: {
  value: Grantable[]
  onValueChange: (value: Grantable[]) => void
}) {
  const { t } = useTranslation()
  return (
    <CheckGroup
      label={t('admins.permissions')}
      className="flex-col"
      options={GRANTABLE.map((permission) => ({
        value: permission,
        label: t(`${permissionKey(permission)}.name`),
        hint: t(`${permissionKey(permission)}.text`),
      }))}
      value={value}
      onValueChange={onValueChange}
    />
  )
}
