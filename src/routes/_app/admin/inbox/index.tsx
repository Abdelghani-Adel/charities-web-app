import { createFileRoute } from '@tanstack/react-router'
import { RequestsTable } from '@/indigents/requests-table'

export const Route = createFileRoute('/_app/admin/inbox/')({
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
