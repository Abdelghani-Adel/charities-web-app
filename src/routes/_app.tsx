import { createFileRoute, redirect } from '@tanstack/react-router'
import { loadUser } from '@/auth/session'
import { AppShell } from '@/layout/app-shell'

/** Everything inside the shell needs a signed-in user whose password is their own. */
export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context, location }) => {
    const user = await loadUser(context.queryClient)
    if (!user) throw redirect({ to: '/login', search: { redirect: location.href } })
    if (user.mustChangePassword) {
      throw redirect({ to: '/change-password', search: { redirect: location.href } })
    }
    return { user }
  },
  component: AppShell,
})
