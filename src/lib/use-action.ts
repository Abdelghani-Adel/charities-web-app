import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorKey } from './error-key'

/** A one-click change: refreshes the given queries, then says how it went in a toast. */
export function useAction<T = void>(options: {
  run: (input: T) => Promise<unknown>
  refresh: QueryKey
  /** i18n key */
  done: string
  /** For the text of `done` */
  values?: Record<string, string>
  onDone?: () => void
}) {
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: options.run,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: options.refresh })
      toast.success(t(options.done, options.values ?? {}))
      options.onDone?.()
    },
    onError: (error) => toast.error(t(errorKey(error))),
  })
}
