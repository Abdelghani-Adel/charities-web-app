import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { requireAny } from '@/auth/access'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { indigentQuery } from '@/indigents/api'
import { EditIndigentForm } from '@/indigents/indigent-form'
import { api } from '@/lib/api'
import { listsQuery } from '@/lists/api'

/** Asks the administration to change a person (UC-03). */
export const Route = createFileRoute('/_app/charity/indigents/$indigentId/edit')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.request'),
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(indigentQuery(params.indigentId)),
      context.queryClient.ensureQueryData(listsQuery),
    ]),
  component: EditPage,
})

function EditPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { indigentId } = Route.useParams()
  const { data: person } = useSuspenseQuery(indigentQuery(indigentId))
  const file = { to: '/charity/indigents/$indigentId', params: { indigentId } } as const
  return (
    <>
      <PageHeader title={t('edit.title.charity', { name: person.fullName })} back={file} />
      <Alert variant="info">
        <Clock />
        <AlertDescription>{t('edit.text')}</AlertDescription>
      </Alert>
      <EditIndigentForm
        person={person}
        submit={t('edit.submit')}
        save={(changes, reason) =>
          api.post('/indigent-requests/edit', { indigentId, changes, reason })
        }
        onSaved={async () => {
          toast.success(t('requests.new.done'))
          await navigate({ ...file, replace: true })
        }}
        cancel={file}
      />
    </>
  )
}
