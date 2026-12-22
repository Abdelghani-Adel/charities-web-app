import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/auth/can'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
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
import { ResetPasswordDialog } from '@/users/reset-password-dialog'
import { charitiesKey, type CharityUser } from './api'

const COLUMNS = ['name', 'username', 'role', 'lastLogin', 'status', 'actions'] as const

function UserStatusBadge({ user }: { user: CharityUser }) {
  const { t } = useTranslation()
  if (!user.isActive) return <Badge variant="neutral">{t('users.status.inactive')}</Badge>
  if (user.mustChangePassword)
    return <Badge variant="warning">{t('users.status.pendingPassword')}</Badge>
  return <Badge variant="success">{t('users.status.active')}</Badge>
}

/** Accounts of one charity, for admins who manage charities. */
export function CharityUsers({ users }: { users: CharityUser[] }) {
  const { t } = useTranslation()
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
        <CardTitle>{t('users.title')}</CardTitle>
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
                <div className="flex gap-1">
                  <Can permission="users.reset_password">
                    <Button variant="ghost" size="sm" onClick={() => setResetting(user)}>
                      <KeyRound />
                      {t('users.resetPassword.action')}
                    </Button>
                  </Can>
                  {user.isActive ? (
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
