import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { KeyRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ForbiddenError, requireAny } from '@/auth/access'
import { charityUsersQuery } from '@/charities/api'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CharityUsers } from '@/users/charity-users'

export const Route = createFileRoute('/_app/charity/employees')({
  beforeLoad: ({ context }) => {
    requireAny(context.user, 'charity.employees.manage')
    if (!context.user.charity) throw new ForbiddenError()
    return { charityId: context.user.charity.id }
  },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(charityUsersQuery(context.charityId)),
  component: EmployeesPage,
})

function EmployeesPage() {
  const { t } = useTranslation()
  const { charityId } = Route.useRouteContext()
  const { data: users } = useSuspenseQuery(charityUsersQuery(charityId))

  return (
    <>
      <p className="text-muted-foreground">{t('employees.intro')}</p>
      <CharityUsers charityId={charityId} users={users} />
      <Alert variant="info">
        <KeyRound />
        <AlertDescription>{t('employees.forgotPassword')}</AlertDescription>
      </Alert>
    </>
  )
}
