import { queryOptions, type QueryClient } from '@tanstack/react-query'
import { api, hasCode } from '@/lib/api'
import type { CurrentUser } from './types'

/** The signed-in user, or null when there is no live session. */
export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: async (): Promise<CurrentUser | null> => {
    try {
      return await api.get<CurrentUser>('/auth/me')
    } catch (error) {
      if (hasCode(error, 'UNAUTHENTICATED')) return null
      throw error
    }
  },
  staleTime: 60_000,
})

/** Route guards use this: asks the API again once the cached answer is over a minute old. */
export const loadUser = (queryClient: QueryClient) => queryClient.fetchQuery(meQuery)

/** Drops the cached user, so the next guard asks the API. */
export const forgetUser = (queryClient: QueryClient) =>
  queryClient.removeQueries({ queryKey: meQuery.queryKey })

export const login = (body: { username: string; password: string }) =>
  api.post<{ mustChangePassword: boolean }>('/auth/login', body)

export const logout = () => api.post('/auth/logout')

export const changePassword = (body: { currentPassword: string; newPassword: string }) =>
  api.post('/auth/change-password', body)
