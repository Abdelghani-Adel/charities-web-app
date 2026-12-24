import { Menu, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { SidebarContent } from './sidebar'

/** Menu button and drawer for screens below the shell breakpoint. Opens from the reading-start side. */
export function MobileMenu() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="ghost" size="icon" className="shell:hidden" aria-label={t('layout.openMenu')}>
          <Menu className="size-5" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/45 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 shell:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          // Radix skips links, so it would start on "Sign out"
          onOpenAutoFocus={(e) => {
            const menu = e.currentTarget as HTMLElement
            const link =
              menu.querySelector<HTMLElement>('a[aria-current=page]') ??
              menu.querySelector<HTMLElement>('nav a')
            if (!link) return
            e.preventDefault()
            link.focus()
          }}
          className="fixed inset-y-0 start-0 z-50 w-65 max-w-[85vw] shadow-xl duration-200 outline-none data-open:animate-in data-closed:animate-out ltr:data-open:slide-in-from-left ltr:data-closed:slide-out-to-left rtl:data-open:slide-in-from-right rtl:data-closed:slide-out-to-right shell:hidden"
        >
          <Dialog.Title className="sr-only">{t('layout.mainMenu')}</Dialog.Title>
          <Dialog.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              className="absolute end-2 top-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              aria-label={t('layout.closeMenu')}
            >
              <X className="size-5" />
            </Button>
          </Dialog.Close>
          <SidebarContent onNavigate={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
