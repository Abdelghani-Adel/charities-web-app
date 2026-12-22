import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { notificationsKey } from './api'

/** Marks one notification as read, or all of them without an id. */
export function useMarkRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id?: string) =>
      api.post(id ? `/notifications/${id}/read` : '/notifications/read-all'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  })
}
