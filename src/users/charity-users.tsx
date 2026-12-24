import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { charitiesKey, type CharityUser, charityUsersQuery } from '@/charities/api'
import { Pager } from '@/components/pager'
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
import { usePage } from '@/lib/use-filters'
import { AddEmployeeDialog } from './add-employee-dialog'
import { UserActions } from './user-actions'
import { UserStatusBadge } from './user-status-badge'

const COLUMNS = ['name', 'username', 'phone', 'role', 'lastLogin', 'status', 'actions'] as const

/** Accounts of one charity, for its owner and for admins who manage charities. */
export function CharityUsers({ charityId }: { charityId: string }) {
  const { t } = useTranslation()
  const me = useUser()
  // As in the API (auth/policies.ts): owners manage employees, admins the owner too
  const mayManage = (user: CharityUser) =>
    user.role === 'charity_employee' || can(me, 'charities.manage')
  const [adding, setAdding] = useState(false)
  const [page, setPage] = usePage()
  const { data, error } = useQuery(charityUsersQuery(charityId, page))
  if (error) return <ErrorPage error={error} reset={() => undefined} />
  if (!data) return <PendingPage />

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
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
              </TableCell>
              <TableCell>
                {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : t('users.never')}
              </TableCell>
              <TableCell>
                <UserStatusBadge user={user} />
              </TableCell>
              <TableCell>
                {mayManage(user) && (
                  <UserActions
                    user={user}
                    refresh={charitiesKey}
                    mayReset={can(me, 'users.reset_password')}
                  />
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
    </Card>
  )
}
