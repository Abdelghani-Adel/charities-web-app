import { createFileRoute } from '@tanstack/react-router'
import { requestsQuery } from '@/indigents/api'
import { RequestsTable } from '@/indigents/requests-table'

export const Route = createFileRoute('/_app/admin/inbox/')({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(requestsQuery({ status: 'pending', page: 1 })),
  component: InboxPage,
})

function InboxPage() {
  return (
    <RequestsTable
      side="admin"
      initial="pending"
      linkTo={({ id }) => ({ to: '/admin/inbox/$requestId', params: { requestId: id } })}
    />
  )
}
