import { createFileRoute, redirect } from '@tanstack/react-router'
import { homePath } from '@/auth/access'
import { loadUser } from '@/auth/session'

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const user = await loadUser(context.queryClient)
    throw redirect({ to: user ? homePath(user) : '/login', replace: true })
  },
})
