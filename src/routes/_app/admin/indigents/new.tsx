import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { requireAny } from '@/auth/access'
import { PageHeader } from '@/components/page-header'
import { IndigentForm } from '@/indigents/indigent-form'
import { emptyIndigent } from '@/indigents/schemas'
import { api } from '@/lib/api'

/** Adds straight to the registry, without a request (FR-C12). */
export const Route = createFileRoute('/_app/admin/indigents/new')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.review'),
  component: AddPage,
})

function AddPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title={t('indigents.add')} back={{ to: '/admin/indigents' }} />
      <IndigentForm
        defaultValues={emptyIndigent}
        submit={t('indigents.addSubmit')}
        save={(body) => api.post<{ id: string }>('/indigents', body)}
        onSaved={async ({ id }) => {
          toast.success(t('indigents.added'))
          await navigate({
            to: '/admin/indigents/$indigentId',
            params: { indigentId: id },
            replace: true,
          })
        }}
        cancel={{ to: '/admin/indigents' }}
      />
    </>
  )
}
