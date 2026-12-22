import { createFileRoute } from '@tanstack/react-router'
import { indigentQuery } from '@/indigents/api'
import { IndigentProfile } from '@/indigents/indigent-profile'

export const Route = createFileRoute('/_app/charity/indigents/$indigentId')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(indigentQuery(params.indigentId)),
  component: ProfilePage,
})

function ProfilePage() {
  return <IndigentProfile id={Route.useParams().indigentId} back={{ to: '/charity/indigents' }} />
}
