import { useTranslation } from 'react-i18next'
import { CheckGroup } from '@/components/check-group'
import { type Grantable, permissionKey, withRequirements } from './api'

export function PermissionChecks({
  options,
  value,
  onValueChange,
}: {
  options: readonly Grantable[]
  value: Grantable[]
  onValueChange: (value: Grantable[]) => void
}) {
  const { t } = useTranslation()
  return (
    <CheckGroup
      label={t('admins.permissions')}
      className="flex-col"
      options={options.map((permission) => ({
        value: permission,
        label: t(`${permissionKey(permission)}.name`),
        hint: t(`${permissionKey(permission)}.text`),
      }))}
      value={value}
      onValueChange={(next) => onValueChange(withRequirements(value, next))}
    />
  )
}
