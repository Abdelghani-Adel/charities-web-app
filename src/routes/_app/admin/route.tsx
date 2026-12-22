import { createFileRoute } from '@tanstack/react-router'
import { requireArea } from '@/auth/access'

export const Route = createFileRoute('/_app/admin')({
  beforeLoad: ({ context }) => requireArea(context.user, 'admin'),
})
