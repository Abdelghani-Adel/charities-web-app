import { createFileRoute } from '@tanstack/react-router'
import { requireAny } from '@/auth/access'
import { listsQuery } from '@/lists/api'

export const Route = createFileRoute('/_app/charity/distributions')({
  beforeLoad: ({ context }) => requireAny(context.user, 'aid.record'),
  loader: ({ context }) => context.queryClient.ensureQueryData(listsQuery),
})
