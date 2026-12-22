import { useTranslation } from 'react-i18next'
import { RecordAidButton } from '@/aid/record-aid-button'
import { useUser } from '@/auth/use-user'
import { Card, CardContent } from '@/components/ui/card'

/** Dashboard until its figures exist (they need data from later sprints). */
export function Welcome() {
  const { t } = useTranslation()
  const user = useUser()
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold">
            {t('dashboard.welcome', { name: user.fullName })}
          </h3>
          <p className="text-muted-foreground">{t('dashboard.empty')}</p>
        </div>
        <RecordAidButton />
      </CardContent>
    </Card>
  )
}
