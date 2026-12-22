import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AddAdminDialog } from '@/admins/add-admin-dialog'
import { type Admin, adminsKey, adminsQuery, permissionKey } from '@/admins/api'
import { PermissionsDialog } from '@/admins/permissions-dialog'
import { requireAny } from '@/auth/access'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { UserActions } from '@/users/user-actions'
import { UserStatusBadge } from '@/users/user-status-badge'

export const Route = createFileRoute('/_app/admin/users')({
  beforeLoad: ({ context }) => requireAny(context.user, 'admins.manage'),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminsQuery),
  component: AdminsPage,
})

const COLUMNS = ['name', 'permissions', 'lastLogin', 'status', 'actions'] as const

function AdminsPage() {
  const { t } = useTranslation()
  const { data: admins } = useSuspenseQuery(adminsQuery)
  const [adding, setAdding] = useState(false)
  const [granting, setGranting] = useState<Admin | null>(null)

  return (
    <>
      <p className="text-muted-foreground">{t('admins.intro')}</p>
      <Card className="pb-0">
        <CardHeader>
          <CardTitle className="self-center">{t('admins.title')}</CardTitle>
          <CardAction>
            <Button size="sm" onClick={() => setAdding(true)}>
              <Plus />
              {t('admins.add')}
            </Button>
          </CardAction>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              {COLUMNS.map((key) => (
                <TableHead key={key}>
                  {t(key === 'permissions' ? 'admins.permissions' : `users.columns.${key}`)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {admins.map((admin) => (
              <TableRow key={admin.id}>
                <TableCell>
                  <span className="font-semibold">{admin.fullName}</span>
                  <bdi className="block text-xs text-muted-foreground">{admin.username}</bdi>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <div className="flex min-w-36 flex-wrap gap-1">
                    {admin.permissions.map((permission) => (
                      <Badge key={permission} variant="primary">
                        {t(`${permissionKey(permission)}.name`)}
                      </Badge>
                    ))}
                    {!admin.permissions.length && (
                      <span className="text-muted-foreground">{t('admins.none')}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {admin.lastLoginAt ? formatDateTime(admin.lastLoginAt) : t('users.never')}
                </TableCell>
                <TableCell>
                  <UserStatusBadge user={admin} />
                </TableCell>
                <TableCell>
                  <UserActions user={admin} refresh={adminsKey} mayReset>
                    <Button variant="ghost" size="sm" onClick={() => setGranting(admin)}>
                      {t('admins.permissions')}
                    </Button>
                  </UserActions>
                </TableCell>
              </TableRow>
            ))}
            {!admins.length && (
              <TableRow>
                <TableCell
                  colSpan={COLUMNS.length}
                  className="py-10 text-center whitespace-normal text-muted-foreground"
                >
                  {t('admins.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
      {adding && <AddAdminDialog onClose={() => setAdding(false)} />}
      {granting && <PermissionsDialog admin={granting} onClose={() => setGranting(null)} />}
    </>
  )
}
