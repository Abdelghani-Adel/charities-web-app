import { createFileRoute } from '@tanstack/react-router'
import { caseQuery } from '@/fundraising/api'
import { CasePage } from '@/fundraising/case-page'

export const Route = createFileRoute('/_app/charity/fundraising/$caseId/')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(caseQuery(params.caseId)),
  component: FundraisingCasePage,
})

function FundraisingCasePage() {
  return <CasePage id={Route.useParams().caseId} />
}
