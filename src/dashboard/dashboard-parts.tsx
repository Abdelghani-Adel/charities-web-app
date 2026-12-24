import { cn } from 'cn'
import { Link, type LinkProps } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useUser } from '@/auth/use-user'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/format'

const TONE = {
  primary: 'bg-primary-soft text-primary',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  neutral: 'bg-muted text-muted-foreground',
} as const

export interface Stat {
  label: string
  value: number
  icon: LucideIcon
  tone?: keyof typeof TONE
  /** The list behind the figure, when the user may open it */
  link?: LinkProps
}

export function Stats({ stats }: { stats: Stat[] }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3 sm:gap-4',
        stats.length > 4 ? 'shell:grid-cols-3 xl:grid-cols-5' : 'shell:grid-cols-4',
      )}
    >
      {stats.map(({ label, value, icon: Icon, tone = 'primary', link }) => (
        <Card
          key={label}
          className={cn(
            // An odd last one fills the row on a phone
            'relative justify-between gap-3 px-4 py-4 max-sm:last:odd:col-span-2 sm:px-5 sm:py-5',
            link && 'transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-md',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-muted-foreground">
              {link ? (
                // Stretched over the card
                <Link {...link} className="after:absolute after:inset-0 hover:underline">
                  {label}
                </Link>
              ) : (
                label
              )}
            </p>
            {/* Nothing to act on, so nothing to draw the eye */}
            <span className={cn('shrink-0 rounded-lg p-2', TONE[value ? tone : 'neutral'])}>
              <Icon className="size-4 sm:size-5" aria-hidden />
            </span>
          </div>
          <p className="text-3xl leading-none font-bold tabular-nums">{formatNumber(value)}</p>
        </Card>
      ))}
    </div>
  )
}

/** A card with a few rows, and a link to all of them. */
export function Panel({
  title,
  action,
  empty,
  children,
}: {
  title: string
  action?: ReactNode
  /** Shown in place of the rows when there are none */
  empty?: string
  children?: ReactNode[]
}) {
  return (
    <Card className="gap-3 px-6">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children?.length ? (
        <ul className="divide-y">{children}</ul>
      ) : (
        <p className="text-muted-foreground">{empty}</p>
      )}
    </Card>
  )
}

export function PanelRow({ children }: { children: ReactNode }) {
  return <li className="flex items-center justify-between gap-3 py-3 last:pb-0">{children}</li>
}

export function Greeting() {
  const { t } = useTranslation()
  return (
    <h1 className="text-lg font-bold">{t('dashboard.welcome', { name: useUser().fullName })}</h1>
  )
}

/** The shape of the figures while they load, so that the page does not jump. */
export function FiguresSkeleton({ stats }: { stats: number }) {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex flex-col gap-4 shell:gap-6">
      <span className="sr-only">{t('common.loading')}</span>
      <div
        className={cn(
          'grid grid-cols-2 gap-3 sm:gap-4',
          stats > 4 ? 'shell:grid-cols-3 xl:grid-cols-5' : 'shell:grid-cols-4',
        )}
      >
        {Array.from({ length: stats }, (_, i) => (
          <Card key={i} className="gap-3 px-5 py-5">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-7 w-1/3" />
          </Card>
        ))}
      </div>
      <div className="grid gap-4 shell:grid-cols-2 shell:gap-6">
        {[0, 1].map((panel) => (
          <Card key={panel} className="px-6">
            <Skeleton className="h-5 w-1/3" />
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-9 w-full" />
            ))}
          </Card>
        ))}
      </div>
    </div>
  )
}
