import { createFileRoute } from '@tanstack/react-router'
import { requireArea } from '@/auth/access'

export const Route = createFileRoute('/_app/charity')({
  beforeLoad: ({ context }) => requireArea(context.user, 'charity'),
})
