import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'

/** A short form in a dialog. Mount it to open it, so each opening starts with fresh values. */
export function FormDialog({
  title,
  description,
  submit,
  dismiss,
  destructive = false,
  pending,
  onSubmit,
  onClose,
  children,
}: {
  title: string
  description: ReactNode
  /** Label of the submit button */
  submit: string
  /** Label of the way out, where "Cancel" could be mistaken for the action */
  dismiss?: string
  destructive?: boolean
  pending: boolean
  onSubmit: () => void
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        // A stray click must not throw away what was typed
        onInteractOutside={(e) => e.preventDefault()}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <form
          noValidate
          className="flex min-w-0 flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit()
          }}
        >
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          {children}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {dismiss ?? t('common.cancel')}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant={destructive ? 'destructive' : 'default'}
              // Solid: the pale variant looks disabled as the main button of a dialog
              className={destructive ? 'bg-destructive text-white hover:bg-destructive/90' : undefined}
              disabled={pending}
            >
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              {submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
