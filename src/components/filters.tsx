import { cn } from 'cn'
import { SlidersHorizontal } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'

/** A list's filters. On phones they wait behind a button, so that the list itself comes first. */
export function Filters({
  count,
  children,
}: {
  /** How many are set, since on phones they cannot be seen */
  count: number
  children: ReactNode
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="sm:hidden"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal />
        {t('common.filters')}
        {!!count && ` (${formatNumber(count)})`}
      </Button>
      <div
        id={id}
        className={cn(
          'contents max-sm:*:animate-in max-sm:*:duration-180 max-sm:*:ease-[cubic-bezier(0.23,1,0.32,1)] max-sm:*:fade-in-0 max-sm:*:slide-in-from-top-1',
          !open && 'max-sm:hidden',
        )}
      >
        {children}
      </div>
    </>
  )
}
