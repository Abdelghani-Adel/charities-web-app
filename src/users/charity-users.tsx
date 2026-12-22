import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { can } from '@/auth/access'
import { Can } from '@/auth/can'
import { useUser } from '@/auth/use-user'
import { charitiesKey, type CharityUser } from '@/charities/api'
import { ConfirmDialog } from '@/components/confirm-dialog'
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
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { useAction } from '@/lib/use-action'
import { AddEmployeeDialog } from './add-employee-dialog'
import { EditUserDialog } from './edit-user-dialog'
import { ResetPasswordDialog } from './reset-password-dialog'

const COLUMNS = ['name', 'username', 'phone', 'role', 'lastLogin', 'status', 'actions'] as const

function UserStatusBadge({ user }: { user: CharityUser }) {
  const { t } = useTranslation()
  if (!user.isActive) return <Badge variant="neutral">{t('users.status.inactive')}</Badge>
  if (user.mustChangePassword)
    return <Badge variant="warning">{t('users.status.pendingPassword')}</Badge>
  return <Badge variant="success">{t('users.status.active')}</Badge>
}

/** Accounts of one charity, for its owner and for admins who manage charities. */
export function CharityUsers({ charityId, users }: { charityId: string; users: CharityUser[] }) {
  const { t } = useTranslation()
  const me = useUser()
  // As in the API (auth/policies.ts): owners manage employees, admins the owner too
  const mayManage = (user: CharityUser) =>
    user.role === 'charity_employee' || can(me, 'charities.manage')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<CharityUser | null>(null)
  const [resetting, setResetting] = useState<CharityUser | null>(null)
  const [deactivating, setDeactivating] = useState<CharityUser | null>(null)
  const deactivate = useAction({
    run: (id: string) => api.post(`/users/${id}/deactivate`),
    refresh: charitiesKey,
    done: 'users.deactivate.done',
    onDone: () => setDeactivating(null),
  })
  const activate = useAction({
    run: (id: string) => api.post(`/users/${id}/activate`),
    refresh: charitiesKey,
    done: 'users.activate.done',
  })

  return (
    <Card className="pb-0">
      <CardHeader>
        <CardTitle className="self-center">{t('users.title')}</CardTitle>
        <CardAction>
          <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
            <Plus />
            {t('users.add.action')}
          </Button>
        </CardAction>
      </CardHeader>
      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map((key) => (
              <TableHead key={key}>{t(`users.columns.${key}`)}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-semibold">{user.fullName}</TableCell>
              <TableCell>
                <bdi>{user.username}</bdi>
              </TableCell>
              <TableCell>
                <bdi>{user.phone}</bdi>
              </TableCell>
              <TableCell>
                <Badge variant={user.role === 'charity_owner' ? 'primary' : 'neutral'}>
                  {t(`users.role.${user.role}`)}
                </Badge>
              </TableCell>
              <TableCell>
                {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : t('users.never')}
              </TableCell>
              <TableCell>
                <UserStatusBadge user={user} />
              </TableCell>
              <TableCell>
                <div className="-ms-2.5 flex">
                  {mayManage(user) && (
                    <Button variant="ghost" size="sm" onClick={() => setEditing(user)}>
                      {t('users.edit.action')}
                    </Button>
                  )}
                  <Can permission="users.reset_password">
                    <Button variant="ghost" size="sm" onClick={() => setResetting(user)}>
                      {t('users.resetPassword.action')}
                    </Button>
                  </Can>
                  {!mayManage(user) ? null : user.isActive ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeactivating(user)}
                    >
                      {t('users.deactivate.action')}
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={activate.isPending}
                      onClick={() => activate.mutate(user.id)}
                    >
                      {t('users.activate.action')}
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {adding && <AddEmployeeDialog charityId={charityId} onClose={() => setAdding(false)} />}
      {editing && <EditUserDialog user={editing} onClose={() => setEditing(null)} />}
      {resetting && (
        <ResetPasswordDialog
          user={resetting}
          refresh={charitiesKey}
          onClose={() => setResetting(null)}
        />
      )}
      {deactivating && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDeactivating(null)}
          title={t('users.deactivate.title', { name: deactivating.fullName })}
          text={t('users.deactivate.text')}
          action={t('users.deactivate.action')}
          pending={deactivate.isPending}
          onConfirm={() => deactivate.mutate(deactivating.id)}
        />
      )}
    </Card>
  )
}
