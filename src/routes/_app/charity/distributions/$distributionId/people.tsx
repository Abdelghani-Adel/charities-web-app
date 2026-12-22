import { createFileRoute } from '@tanstack/react-router'
import { ForbiddenError, requireAny } from '@/auth/access'
import { distributionQuery } from '@/distributions/api'
import { PickPeople } from '@/distributions/pick-people'

export const Route = createFileRoute('/_app/charity/distributions/$distributionId/people')({
  beforeLoad: ({ context }) => requireAny(context.user, 'distributions.manage'),
  loader: async ({ context, params }) => {
    const item = await context.queryClient.ensureQueryData(distributionQuery(params.distributionId))
    if (item.status !== 'open') throw new ForbiddenError()
  },
  component: PickPeoplePage,
})

function PickPeoplePage() {
  return <PickPeople id={Route.useParams().distributionId} />
}
