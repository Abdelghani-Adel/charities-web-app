import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AddAdminDialog } from '@/admins/add-admin-dialog'
import { ADMIN_GRANTABLE, type Admin, adminsKey, adminsQuery, permissionKey } from '@/admins/api'
import { PermissionsDialog } from '@/admins/permissions-dialog'
import { requireAny } from '@/auth/access'
import { Pager } from '@/components/pager'
import { PrintButton, PrintHeading, usePrintableList } from '@/components/printable-list'
import { ErrorPage, PendingPage } from '@/components/status-page'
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
import { usePage, usePageSize } from '@/lib/use-filters'
import { UserActions } from '@/users/user-actions'
import { UserStatusBadge } from '@/users/user-status-badge'

export const Route = createFileRoute('/_app/admin/users')({
  beforeLoad: ({ context }) => requireAny(context.user, 'admins.manage'),
  component: AdminsPage,
})

const COLUMNS = ['name', 'permissions', 'lastLogin', 'status', 'actions'] as const

function AdminsPage() {
  const { t } = useTranslation()
  const [page, setPage] = usePage()
  const [size] = usePageSize()
  const list = usePrintableList({ page, size }, adminsQuery)
  const { data, error } = list
  const [adding, setAdding] = useState(false)
  const [granting, setGranting] = useState<Admin | null>(null)
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  return (
    <>
      <PrintHeading list={list} title={t('admins.title')} />
      <p className="print:hidden text-muted-foreground">{t('admins.intro')}</p>
      <Card className="gap-0 pb-0 print:pt-0">
        <CardHeader className="pb-4 print:hidden">
          <CardTitle className="self-center">{t('admins.title')}</CardTitle>
          <CardAction className="flex flex-wrap gap-2">
            <PrintButton list={list} />
            <Button onClick={() => setAdding(true)}>
              <Plus />
              {t('admins.add')}
            </Button>
          </CardAction>
        </CardHeader>
        <Table className="print:text-xs">
          <TableHeader>
            <TableRow>
              {COLUMNS.map((key) => (
                <TableHead key={key} className={key === 'actions' ? 'print:hidden' : undefined}>
                  {t(key === 'permissions' ? 'admins.permissions' : `users.columns.${key}`)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((admin) => (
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
                <TableCell className="print:hidden">
                  <UserActions user={admin} refresh={adminsKey} mayReset>
                    <Button variant="ghost" size="sm" onClick={() => setGranting(admin)}>
                      {t('admins.permissions')}
                    </Button>
                  </UserActions>
                </TableCell>
              </TableRow>
            ))}
            {!data.items.length && (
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
        <Pager
          page={page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={(next, options) => void setPage(next, options)}
        />
      </Card>
      {adding && <AddAdminDialog onClose={() => setAdding(false)} />}
      {granting && (
        <PermissionsDialog
          user={granting}
          path={`/admins/${granting.id}/permissions`}
          options={ADMIN_GRANTABLE}
          refresh={adminsKey}
          onClose={() => setGranting(null)}
        />
      )}
    </>
  )
}
