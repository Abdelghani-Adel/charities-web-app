import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Check, CircleCheck, SquarePen, TriangleAlert, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { aidKey } from '@/aid/api'
import { AidRequestDetails } from '@/aid/aid-request'
import { requireAny } from '@/auth/access'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FieldFrame } from '@/components/field-frame'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { type AddRequest, registryKey, requestQuery, type RequestType } from '@/indigents/api'
import { RequestStatusBadge, RequestTypeBadge } from '@/indigents/badges'
import { EditDiff } from '@/indigents/edit-diff'
import { IndigentFacts } from '@/indigents/indigent-facts'
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useAction } from '@/lib/use-action'
import { notificationsKey } from '@/notifications/api'

export const Route = createFileRoute('/_app/admin/inbox/$requestId')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.review'),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(requestQuery(params.requestId)),
  component: ReviewPage,
})

function ReviewPage() {
  const { t } = useTranslation()
  const { requestId } = Route.useParams()
  const { data: request } = useSuspenseQuery(requestQuery(requestId))
  const pending = request.status === 'pending'

  return (
    <>
      <PageHeader title={request.fullName} back={{ to: '/admin/inbox' }} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-muted-foreground">
        <RequestTypeBadge type={request.type} />
        <RequestStatusBadge status={request.status} />
        {request.charity && <span>{localName(request.charity)}</span>}
        <span>
          {t('requests.sent', { name: request.submittedBy, date: formatDateTime(request.submittedAt) })}
        </span>
        {request.indigentId && (
          <Button size="sm" variant="outline" asChild>
            <Link to="/admin/indigents/$indigentId" params={{ indigentId: request.indigentId }}>
              {t('search.open')}
            </Link>
          </Button>
        )}
      </div>
      {request.type === 'edit' ? (
        <EditDiff request={request} />
      ) : request.type !== 'add' ? (
        <AidRequestDetails request={request} />
      ) : (
        <>
          {pending && <Similar request={request} />}
          <Card>
            <CardContent>
              <IndigentFacts data={request.data} />
            </CardContent>
          </Card>
        </>
      )}
      {pending ? (
        <Decision id={requestId} type={request.type} name={request.fullName} />
      ) : (
        request.reviewNote && (
          <Card>
            <CardHeader>
              <CardTitle>{t('requests.note')}</CardTitle>
            </CardHeader>
            <CardContent className="whitespace-pre-line">{request.reviewNote}</CardContent>
          </Card>
        )
      )}
    </>
  )
}

/** Possible duplicates (FR-C7). The National ID itself was checked when the request was sent. */
function Similar({ request }: { request: AddRequest }) {
  const { t } = useTranslation()
  if (!request.similar.length) {
    return (
      <Alert variant="success">
        <CircleCheck />
        <AlertDescription>{t('review.noSimilar')}</AlertDescription>
      </Alert>
    )
  }
  return (
    <Alert variant="warning">
      <TriangleAlert />
      <AlertDescription>
        {t('review.similar')}
        <ul className="mt-1 list-disc ps-5">
          {request.similar.map((person) => (
            <li key={person.id}>
              <Link to="/admin/indigents/$indigentId" params={{ indigentId: person.id }}>
                {person.fullName}
              </Link>{' '}
              ({t(`review.reason.${person.reason}`)})
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}

const OUTCOMES = {
  approve: { icon: Check, variant: 'default' },
  'request-changes': { icon: SquarePen, variant: 'outline' },
  reject: { icon: X, variant: 'destructive' },
} as const
type Outcome = keyof typeof OUTCOMES

function Decision({ id, type, name }: { id: string; type: RequestType; name: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const [noteMissing, setNoteMissing] = useState(false)
  const [outcome, setOutcome] = useState<Outcome>('approve')
  const [rejecting, setRejecting] = useState(false)
  const decide = useAction({
    run: (chosen: Outcome) => api.post(`/indigent-requests/${id}/${chosen}`, { note }),
    refresh: registryKey,
    done: outcome === 'approve' ? `review.done.approve.${type}` : `review.done.${outcome}`,
    values: { name },
    onDone: () => {
      // Approving may have changed aid
      void queryClient.invalidateQueries({ queryKey: aidKey })
      // Decided, so no longer unread
      void queryClient.invalidateQueries({ queryKey: notificationsKey })
      void navigate({ to: '/admin/inbox' })
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('review.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FieldFrame
          label={t('review.note')}
          hint={t('review.noteHint')}
          errors={[noteMissing ? { message: 'validation.reviewNote' } : undefined]}
        >
          {(control) => (
            <Textarea {...control} value={note} onChange={(e) => setNote(e.target.value)} />
          )}
        </FieldFrame>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(OUTCOMES) as Outcome[]).map((key) => {
            const { icon: Icon, variant } = OUTCOMES[key]
            return (
              <Button
                key={key}
                variant={variant}
                disabled={decide.isPending}
                onClick={() => {
                  const missing = key !== 'approve' && !note.trim()
                  setNoteMissing(missing)
                  if (missing) return
                  setOutcome(key)
                  // It ends the request, and sits beside a button that does not
                  if (key === 'reject') setRejecting(true)
                  else decide.mutate(key)
                }}
              >
                <Icon />
                {t(`review.${key}`)}
              </Button>
            )
          })}
        </div>
        <ConfirmDialog
          open={rejecting}
          onOpenChange={setRejecting}
          title={t('review.rejectTitle', { name })}
          text={t('review.rejectText')}
          action={t('review.reject')}
          pending={decide.isPending}
          onConfirm={() => decide.mutate('reject')}
        />
      </CardContent>
    </Card>
  )
}
