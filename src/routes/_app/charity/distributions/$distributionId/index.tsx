import { createFileRoute } from '@tanstack/react-router'
import { distributionQuery } from '@/distributions/api'
import { DistributionPage } from '@/distributions/distribution-page'

export const Route = createFileRoute('/_app/charity/distributions/$distributionId/')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(distributionQuery(params.distributionId)),
  component: DistributionDetailsPage,
})

function DistributionDetailsPage() {
  const id = Route.useParams().distributionId
  return <DistributionPage key={id} id={id} />
}
