import { createFileRoute } from '@tanstack/react-router'
import { distributionQuery } from '@/distributions/api'
import { DistributionSheet } from '@/distributions/distribution-sheet'

export const Route = createFileRoute('/_app/charity/distributions/$distributionId/print')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(distributionQuery(params.distributionId)),
  component: DistributionSheetPage,
})

function DistributionSheetPage() {
  const { id, name } = Route.useLoaderData()
  return <DistributionSheet id={id} name={name} />
}
