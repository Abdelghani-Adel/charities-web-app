import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { hasCode } from '@/lib/api'
import { logout } from './session'

export function useLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async () => {
      try {
        await logout()
      } catch (error) {
        // The session had already ended, which is what we wanted
        if (!hasCode(error, 'UNAUTHENTICATED')) throw error
      }
    },
    onSuccess: async () => {
      // Nothing of this user may stay cached for the next one
      queryClient.clear()
      await navigate({ to: '/login' })
    },
    onError: () => toast.error(t('auth.logoutFailed')),
  })
}
