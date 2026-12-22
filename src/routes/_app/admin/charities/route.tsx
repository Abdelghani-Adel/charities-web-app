import { createFileRoute } from '@tanstack/react-router'
import { requireAny } from '@/auth/access'

export const Route = createFileRoute('/_app/admin/charities')({
  beforeLoad: ({ context }) => requireAny(context.user, 'charities.manage'),
})
