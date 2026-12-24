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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

/** Asks before an action that signs people out or stops their work. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  action,
  dismiss,
  variant = 'destructive',
  pending,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  text: ReactNode
  action: string
  /** Label of the way out, where "Cancel" could be mistaken for the action */
  dismiss?: string
  variant?: 'destructive' | 'default'
  pending: boolean
  onConfirm: () => void
}) {
  const { t } = useTranslation()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{dismiss ?? t('common.cancel')}</Button>
          </DialogClose>
          <Button
            variant={variant}
            // Solid: the pale variant looks disabled as the main button of a dialog
            className={variant === 'destructive' ? 'bg-destructive text-white hover:bg-destructive/90' : undefined}
            disabled={pending}
            onClick={onConfirm}
          >
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
