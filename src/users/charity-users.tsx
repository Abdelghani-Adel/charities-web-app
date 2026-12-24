import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EMPLOYEE_PERMISSIONS } from '@/admins/api'
import { PermissionsDialog } from '@/admins/permissions-dialog'
import { can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { charitiesKey, type CharityUser, charityUsersQuery } from '@/charities/api'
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
import { formatDateTime, formatNumber } from '@/lib/format'
import { usePage, usePageSize } from '@/lib/use-filters'
import { AddEmployeeDialog } from './add-employee-dialog'
import { UserActions } from './user-actions'
import { UserStatusBadge } from './user-status-badge'

const COLUMNS = ['name', 'username', 'phone', 'role', 'lastLogin', 'status', 'actions'] as const

/** Accounts of one charity, for its owner and for admins who manage charities. */
export function CharityUsers({
  charityId,
  printable = false,
}: {
  charityId: string
  /** Where the page is this list and nothing else */
  printable?: boolean
}) {
  const { t } = useTranslation()
  const me = useUser()
  // As in the API (auth/policies.ts): owners manage employees, admins the owner too
  const mayManage = (user: CharityUser) =>
    user.role === 'charity_employee' || can(me, 'charities.manage')
  const mayGrant = (user: CharityUser) =>
    user.role === 'charity_employee' && can(me, 'charity.employees.grant')
  const [adding, setAdding] = useState(false)
  const [granting, setGranting] = useState<CharityUser | null>(null)
  const [page, setPage] = usePage()
  const [size] = usePageSize()
  const list = usePrintableList({ page, size }, (paging) =>
    charityUsersQuery(charityId, paging),
  )
  const { data, error } = list
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  return (
    <>
      {printable && <PrintHeading list={list} title={t('nav.charity.employees')} />}
      <Card className="gap-0 pb-0 print:pt-0">
        <CardHeader className="pb-4 print:hidden">
          <CardTitle className="self-center">{t('users.title')}</CardTitle>
          <CardAction className="flex flex-wrap gap-2">
            {printable && <PrintButton list={list} />}
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus />
              {t('users.add.action')}
            </Button>
          </CardAction>
        </CardHeader>
        <Table className="print:text-xs">
          <TableHeader>
            <TableRow>
              {COLUMNS.map((key) => (
                <TableHead key={key} className={key === 'actions' ? 'print:hidden' : undefined}>{t(`users.columns.${key}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((user) => (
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
                  {user.role === 'charity_employee' && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {t('users.permissionCount', {
                        shown: formatNumber(user.permissions.length),
                        total: formatNumber(EMPLOYEE_PERMISSIONS.length),
                      })}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : t('users.never')}
                </TableCell>
                <TableCell>
                  <UserStatusBadge user={user} />
                </TableCell>
                <TableCell className="print:hidden">
                  {mayManage(user) && (
                    <UserActions
                      user={user}
                      refresh={charitiesKey}
                      mayReset={can(me, 'users.reset_password')}
                    >
                      {mayGrant(user) && (
                        <Button variant="ghost" size="sm" onClick={() => setGranting(user)}>
                          {t('admins.permissions')}
                        </Button>
                      )}
                    </UserActions>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager
          page={page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={(next, options) => void setPage(next, options)}
        />
        {adding && <AddEmployeeDialog charityId={charityId} onClose={() => setAdding(false)} />}
        {granting && (
          <PermissionsDialog
            user={granting}
            path={`/users/${granting.id}/permissions`}
            options={EMPLOYEE_PERMISSIONS}
            refresh={charitiesKey}
            onClose={() => setGranting(null)}
          />
        )}
      </Card>
    </>
  )
}
