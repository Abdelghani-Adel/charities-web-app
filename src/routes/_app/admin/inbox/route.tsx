import { createFileRoute } from '@tanstack/react-router'
import { requireAny } from '@/auth/access'

export const Route = createFileRoute('/_app/admin/inbox')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.review', 'abuse.moderate'),
})
