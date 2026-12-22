import { createFileRoute } from '@tanstack/react-router'
import { requireAny } from '@/auth/access'

export const Route = createFileRoute('/_app/charity/search')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.search'),
})
