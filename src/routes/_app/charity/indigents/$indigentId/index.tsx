import { createFileRoute } from '@tanstack/react-router'
import { indigentQuery } from '@/indigents/api'
import { IndigentProfile } from '@/indigents/indigent-profile'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/charity/indigents/$indigentId/')({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(indigentQuery(params.indigentId)),
      context.queryClient.ensureQueryData(listsQuery),
    ]),
  component: ProfilePage,
})

function ProfilePage() {
  return <IndigentProfile id={Route.useParams().indigentId} back={{ to: '/charity/indigents' }} />
}
