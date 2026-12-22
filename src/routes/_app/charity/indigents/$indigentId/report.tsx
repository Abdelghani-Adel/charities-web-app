import { createFileRoute } from '@tanstack/react-router'
import { indigentQuery } from '@/indigents/api'
import { IndigentReport } from '@/indigents/indigent-report'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/charity/indigents/$indigentId/report')({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(indigentQuery(params.indigentId)),
      context.queryClient.ensureQueryData(listsQuery),
    ]),
  component: ReportPage,
})

function ReportPage() {
  const { indigentId } = Route.useParams()
  return (
    <IndigentReport
      id={indigentId}
      back={{ to: '/charity/indigents/$indigentId', params: { indigentId } }}
    />
  )
}
