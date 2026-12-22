import type { QueryKey } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { EditUserDialog } from './edit-user-dialog'
import { ResetPasswordDialog } from './reset-password-dialog'

/** Buttons at the end of a user's row: edit, set a password, turn the account on or off. */
export function UserActions({
  user,
  refresh,
  mayReset,
  children,
}: {
  user: {
    id: string
    fullName: string
    username: string
    phone: string | null
    isActive: boolean
  }
  /** Query to refresh after a change */
  refresh: QueryKey
  mayReset: boolean
  /** More buttons, shown first */
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState<'edit' | 'reset' | 'deactivate' | null>(null)
  const close = () => setOpen(null)
  const deactivate = useAction({
    run: () => api.post(`/users/${user.id}/deactivate`),
    refresh,
    done: 'users.deactivate.done',
    onDone: close,
  })
  const activate = useAction({
    run: () => api.post(`/users/${user.id}/activate`),
    refresh,
    done: 'users.activate.done',
  })

  return (
    <div className="-ms-2.5 flex">
      {children}
      <Button variant="ghost" size="sm" onClick={() => setOpen('edit')}>
        {t('users.edit.action')}
      </Button>
      {mayReset && (
        <Button variant="ghost" size="sm" onClick={() => setOpen('reset')}>
          {t('users.resetPassword.action')}
        </Button>
      )}
      {user.isActive ? (
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => setOpen('deactivate')}
        >
          {t('users.deactivate.action')}
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          disabled={activate.isPending}
          onClick={() => activate.mutate()}
        >
          {t('users.activate.action')}
        </Button>
      )}
      {open === 'edit' && <EditUserDialog user={user} refresh={refresh} onClose={close} />}
      {open === 'reset' && <ResetPasswordDialog user={user} refresh={refresh} onClose={close} />}
      <ConfirmDialog
        open={open === 'deactivate'}
        onOpenChange={(isOpen) => !isOpen && close()}
        title={t('users.deactivate.title', { name: user.fullName })}
        text={t('users.deactivate.text')}
        action={t('users.deactivate.action')}
        pending={deactivate.isPending}
        onConfirm={() => deactivate.mutate()}
      />
    </div>
  )
}
