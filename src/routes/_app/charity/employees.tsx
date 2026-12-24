import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ForbiddenError, requireAny } from '@/auth/access'
import { CharityUsers } from '@/users/charity-users'

export const Route = createFileRoute('/_app/charity/employees')({
  beforeLoad: ({ context }) => {
    requireAny(context.user, 'charity.employees.manage')
    if (!context.user.charity) throw new ForbiddenError()
    return { charityId: context.user.charity.id }
  },
  component: EmployeesPage,
})

function EmployeesPage() {
  const { t } = useTranslation()
  const { charityId } = Route.useRouteContext()

  return (
    <>
      <p className="print:hidden text-muted-foreground">{t('employees.intro')}</p>
      <CharityUsers charityId={charityId} printable />
    </>
  )
}
