import { Link } from '@tanstack/react-router'
import { Clock, SquarePen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { areaOf, can } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { Indigent, OpenEdit } from './api'

/** Edits directly for reviewers, by request for charities. Hidden while the charity's own request is open. */
export function EditIndigentButton({ person }: { person: Indigent }) {
  const { t } = useTranslation()
  const user = useUser()
  const area = areaOf(user)
  if (area === 'admin' ? !can(user, 'indigents.review') : person.openEdits.some((edit) => edit.own))
    return null
  return (
    <Button variant="outline" asChild>
      <Link to={`/${area}/indigents/$indigentId/edit`} params={{ indigentId: person.id }}>
        <SquarePen />
        {t(`edit.action.${area}`)}
      </Link>
    </Button>
  )
}

/** Says that changes to this person are waiting (UC-03). */
export function EditNotices({ edits }: { edits: OpenEdit[] }) {
  const { t } = useTranslation()
  const area = areaOf(useUser())
  // Those the user cannot open all say the same, so once is enough
  const closed = edits.find((edit) => !edit.requestId)
  const shown = [...edits.filter((edit) => edit.requestId), ...(closed ? [closed] : [])]
  return shown.map(({ requestId, status, own }) => {
    const toComplete = status === 'changes_requested'
    const text = own ? (toComplete ? 'returned' : 'own') : requestId ? 'review' : 'other'
    return (
      <Alert key={requestId ?? 'other'} variant={toComplete ? 'warning' : 'info'}>
        {toComplete ? <SquarePen /> : <Clock />}
        <AlertDescription>
          {t(`edit.open.${text}`)}{' '}
          {requestId && (
            <Link
              to={area === 'admin' ? '/admin/inbox/$requestId' : '/charity/requests/$requestId'}
              params={{ requestId }}
            >
              {t('search.openRequest')}
            </Link>
          )}
        </AlertDescription>
      </Alert>
    )
  })
}
