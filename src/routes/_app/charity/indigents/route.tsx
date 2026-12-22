import { createFileRoute } from '@tanstack/react-router'
import { requireAny } from '@/auth/access'

export const Route = createFileRoute('/_app/charity/indigents')({
  beforeLoad: ({ context }) => requireAny(context.user, 'indigents.search'),
})
