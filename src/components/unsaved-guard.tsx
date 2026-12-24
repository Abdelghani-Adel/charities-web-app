import { useQueryClient } from '@tanstack/react-query'
import { useBlocker } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from './confirm-dialog'

/** Asks before leaving a page whose form was filled in and not saved. */
export function UnsavedGuard({ changed }: { /** Asked at the moment of leaving */ changed: () => boolean }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  // A form that is being saved leaves the page by itself. Asked of the client,
  // since a quick answer comes before the next render
  const unsaved = () => !queryClient.isMutating() && changed()
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      // Filters and tabs change the address of the same page; signing out or an ended session must go through
      current.pathname !== next.pathname && next.pathname !== '/login' && unsaved(),
    enableBeforeUnload: unsaved,
    withResolver: true,
  })
  return (
    <ConfirmDialog
      open={blocker.status === 'blocked'}
      onOpenChange={(open) => !open && blocker.reset?.()}
      title={t('unsaved.title')}
      text={t('unsaved.text')}
      action={t('unsaved.leave')}
      dismiss={t('unsaved.stay')}
      pending={false}
      onConfirm={() => blocker.proceed?.()}
    />
  )
}
