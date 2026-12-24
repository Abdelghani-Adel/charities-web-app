import { createFileRoute, useLocation, useNavigate } from '@tanstack/react-router'
import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { requireAny } from '@/auth/access'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { IndigentForm } from '@/indigents/indigent-form'
import { emptyIndigent } from '@/indigents/schemas'
import { api } from '@/lib/api'
import { listsQuery } from '@/lists/api'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** Carries a searched National ID to the add form */
    nationalId?: string
  }
}

export const Route = createFileRoute('/_app/charity/indigents/new')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.request'),
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
  component: NewRequestPage,
})

function NewRequestPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const nationalId = useLocation({ select: (l) => l.state.nationalId }) ?? ''
  return (
    <>
      <PageHeader title={t('requests.new.title')} back={{ to: '/charity/indigents' }} />
      <Alert variant="info">
        <Clock />
        <AlertDescription>{t('requests.new.text')}</AlertDescription>
      </Alert>
      <IndigentForm
        defaultValues={{ ...emptyIndigent, nationalId }}
        submit={t('requests.new.submit')}
        save={(body) => api.post<{ id: string }>('/indigent-requests', body)}
        onSaved={async () => {
          toast.success(t('requests.new.done'))
          await navigate({ to: '/charity/requests', replace: true })
        }}
        cancel={{ to: '/charity/indigents' }}
      />
    </>
  )
}
