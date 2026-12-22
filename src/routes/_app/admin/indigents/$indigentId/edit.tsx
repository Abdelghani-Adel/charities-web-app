import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { requireAny } from '@/auth/access'
import { PageHeader } from '@/components/page-header'
import { indigentQuery } from '@/indigents/api'
import { EditIndigentForm } from '@/indigents/indigent-form'
import { api } from '@/lib/api'
import { listsQuery } from '@/lists/api'

/** Changes a person at once, without a request (FR-C12). */
export const Route = createFileRoute('/_app/admin/indigents/$indigentId/edit')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.review'),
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
  const file = { to: '/admin/indigents/$indigentId', params: { indigentId } } as const
  return (
    <>
      <PageHeader title={t('edit.title.admin', { name: person.fullName })} back={file} />
      <EditIndigentForm
        person={person}
        direct
        submit={t('common.save')}
        save={(changes) => api.patch(`/indigents/${indigentId}`, changes)}
        onSaved={async () => {
          toast.success(t('edit.saved'))
          await navigate({ ...file, replace: true })
        }}
        cancel={file}
      />
    </>
  )
}
