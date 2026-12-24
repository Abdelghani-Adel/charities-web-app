import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Flag, Info, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { abuseKey, reportQuery } from '@/abuse/api'
import { ReportStatusBadge } from '@/abuse/report-status-badge'
import { WithdrawReportButton } from '@/abuse/undo-actions'
import { AidHistory } from '@/aid/aid-history'
import { can, requireAny } from '@/auth/access'
import { useUser } from '@/auth/use-user'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { FieldFrame } from '@/components/field-frame'
import { PageHeader } from '@/components/page-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { registryKey } from '@/indigents/api'
import { ReasonCard } from '@/indigents/change-table'
import { api } from '@/lib/api'
import { formatDateTime, formatDay, formatNumber } from '@/lib/format'
import { localName } from '@/lib/local-name'
import { useAction } from '@/lib/use-action'
import { notificationsKey } from '@/notifications/api'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/admin/inbox/reports/$reportId')({
  beforeLoad: ({ context }) => requireAny(context.user, 'abuse.moderate'),
  // The lists fill the filter of the aid history
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(reportQuery(params.reportId)),
      context.queryClient.ensureQueryData(listsQuery),
    ]),
  component: ReviewReportPage,
})

const inbox = (tab?: string) => ({ to: '/admin/inbox', search: { tab } as never }) as const

function ReviewReportPage() {
  const { t } = useTranslation()
  const user = useUser()
  const { reportId } = Route.useParams()
  const { data: report } = useSuspenseQuery(reportQuery(reportId))
  const { indigent, others } = report
  // Without the other permission the inbox has no tabs
  const back = inbox(can(user, 'indigents.review') ? 'reports' : undefined)

  return (
    <>
      <PageHeader title={indigent.fullName} back={back} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-muted-foreground">
        <ReportStatusBadge status={report.status} />
        <span>{localName(report.charity)}</span>
        <span>
          {t('requests.sent', {
            name: report.submittedBy,
            date: formatDateTime(report.createdAt),
          })}
        </span>
        <Button size="sm" variant="outline" asChild>
          <Link to="/admin/indigents/$indigentId" params={{ indigentId: indigent.id }}>
            {t('search.open')}
          </Link>
        </Button>
      </div>
      {Object.values(others).some(Boolean) && (
        <Alert variant="info">
          <Info />
          <AlertDescription>
            {t('abuse.review.others', {
              confirmed: formatNumber(others.confirmed),
              pending: formatNumber(others.pending),
              rejected: formatNumber(others.rejected),
            })}{' '}
            <Link
              to="/admin/indigents/$indigentId"
              params={{ indigentId: indigent.id }}
              search={{ tab: 'reports' } as never}
            >
              {t('abuse.review.seeOthers')}
            </Link>
          </AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{t(`abuse.type.${report.type}`)}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {report.incidentDate && (
            <p className="text-muted-foreground">
              {t('abuse.columns.incidentDate')}: {formatDay(report.incidentDate)}
            </p>
          )}
          <p className="break-words whitespace-pre-line">{report.description}</p>
        </CardContent>
      </Card>
      {/* Before the decision: for aid taken twice, this is the evidence */}
      <AidHistory indigentId={indigent.id} name={indigent.fullName} />
      {!can(user, 'reports.view_all') && (
        <p className="text-xs text-muted-foreground">{t('abuse.review.publicOnly')}</p>
      )}
      {report.status === 'pending' ? (
        <Decision id={reportId} name={indigent.fullName} back={back} />
      ) : (
        report.reviewNote && (
          <ReasonCard title={t('abuse.columns.note')} reason={report.reviewNote} />
        )
      )}
      {report.status === 'confirmed' && <WithdrawReportButton id={reportId} />}
    </>
  )
}

function Decision({
  id,
  name,
  back,
}: {
  id: string
  name: string
  back: ReturnType<typeof inbox>
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const [noteMissing, setNoteMissing] = useState(false)
  const [asking, setAsking] = useState(false)
  const [outcome, setOutcome] = useState<'confirm' | 'reject'>('confirm')
  const decide = useAction({
    run: (chosen: 'confirm' | 'reject') => api.post(`/abuse-reports/${id}/${chosen}`, { note }),
    refresh: abuseKey,
    done: `abuse.review.done.${outcome}`,
    onDone: () => {
      // Confirming flags the person
      void queryClient.invalidateQueries({ queryKey: registryKey })
      // Decided, so no longer unread
      void queryClient.invalidateQueries({ queryKey: notificationsKey })
      void navigate(back)
    },
  })
  const choose = (chosen: 'confirm' | 'reject') => {
    const missing = chosen === 'reject' && !note.trim()
    setNoteMissing(missing)
    if (missing) return
    setOutcome(chosen)
    decide.mutate(chosen)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('review.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-muted-foreground">{t('abuse.review.effect')}</p>
        <FieldFrame
          label={t('review.note')}
          hint={t('abuse.review.noteHint')}
          errors={[noteMissing ? { message: 'validation.reviewNote' } : undefined]}
        >
          {(control) => (
            <Textarea
              {...control}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </FieldFrame>
        <div className="flex flex-wrap gap-3">
          <Button variant="destructive" disabled={decide.isPending} onClick={() => setAsking(true)}>
            <Flag />
            {t('abuse.review.confirm')}
          </Button>
          <Button variant="outline" disabled={decide.isPending} onClick={() => choose('reject')}>
            <X />
            {t('abuse.review.reject')}
          </Button>
        </div>
        <ConfirmDialog
          open={asking}
          onOpenChange={setAsking}
          title={t('abuse.review.confirmTitle', { name })}
          text={t('abuse.review.effect')}
          action={t('abuse.review.confirm')}
          pending={decide.isPending}
          onConfirm={() => choose('confirm')}
        />
      </CardContent>
    </Card>
  )
}
