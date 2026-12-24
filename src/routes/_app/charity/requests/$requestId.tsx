import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ResendAidRequest } from '@/aid/aid-actions'
import { AidRequestDetails } from '@/aid/aid-request'
import { can, requireAny } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { type EditRequest, indigentQuery, requestQuery } from '@/indigents/api'
import { RequestStatusBadge, RequestTypeBadge } from '@/indigents/badges'
import { EditDiff } from '@/indigents/edit-diff'
import { IndigentFacts } from '@/indigents/indigent-facts'
import { EditIndigentForm, IndigentForm } from '@/indigents/indigent-form'
import { toValues } from '@/indigents/schemas'
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/charity/requests/$requestId')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.search'),
  // The lists fill the forms for completing a request
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(requestQuery(params.requestId)),
      context.queryClient.ensureQueryData(listsQuery),
    ]),
  component: MyRequestPage,
})

function MyRequestPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { requestId } = Route.useParams()
  const { data: request } = useSuspenseQuery(requestQuery(requestId))
  const user = useUser()
  const toComplete = request.status === 'changes_requested'
  const completes =
    toComplete &&
    can(user, request.type === 'add' || request.type === 'edit' ? 'indigents.request' : 'aid.record')
  const resent = async () => {
    toast.success(t('requests.resubmit.done'))
    await navigate({ to: '/charity/requests' })
  }

  return (
    <>
      <PageHeader title={request.fullName} back={{ to: '/charity/requests' }} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-muted-foreground">
        <RequestTypeBadge type={request.type} />
        <RequestStatusBadge status={request.status} />
        <span>
          {t('requests.sent', { name: request.submittedBy, date: formatDateTime(request.submittedAt) })}
        </span>
        {request.indigentId && (
          <Button size="sm" variant="outline" asChild>
            <Link to="/charity/indigents/$indigentId" params={{ indigentId: request.indigentId }}>
              {t('search.open')}
            </Link>
          </Button>
        )}
      </div>
      {request.reviewNote && request.status !== 'pending' && (
        <Alert variant={request.status === 'rejected' ? 'danger' : toComplete ? 'warning' : 'info'}>
          <AlertTitle>{t('requests.note')}</AlertTitle>
          <AlertDescription className="whitespace-pre-line">{request.reviewNote}</AlertDescription>
        </Alert>
      )}
      {request.type === 'edit' ? (
        completes ? (
          <CompleteEdit request={request} onSaved={resent} />
        ) : (
          <EditDiff request={request} />
        )
      ) : request.type !== 'add' ? (
        <>
          <AidRequestDetails request={request} />
          {completes && <ResendAidRequest request={request} onSent={() => void resent()} />}
        </>
      ) : completes ? (
        <IndigentForm
          defaultValues={toValues(request.data)}
          submit={t('requests.resubmit.submit')}
          save={(body) => api.put(`/indigent-requests/${requestId}`, body)}
          onSaved={resent}
          cancel={{ to: '/charity/requests' }}
        />
      ) : (
        <Card>
          <CardContent>
            <IndigentFacts data={request.data} />
          </CardContent>
        </Card>
      )}
    </>
  )
}

/** The returned changes over the person's present data. */
function CompleteEdit({ request, onSaved }: { request: EditRequest; onSaved: () => Promise<void> }) {
  const { t } = useTranslation()
  const { data: person } = useSuspenseQuery(indigentQuery(request.indigentId!))
  return (
    <EditIndigentForm
      person={person}
      request={request}
      submit={t('requests.resubmit.submit')}
      save={(changes, reason) =>
        api.put(`/indigent-requests/${request.id}/edit`, { changes, reason })
      }
      onSaved={onSaved}
      cancel={{ to: '/charity/requests' }}
    />
  )
}
