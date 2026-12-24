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
        'grid gap-4 sm:grid-cols-2',
        stats.length > 4 ? 'shell:grid-cols-3 xl:grid-cols-5' : 'shell:grid-cols-4',
      )}
    >
      {stats.map(({ label, value, icon: Icon, tone = 'primary', link }) => (
        <Card key={label} className="relative flex-row items-center justify-between px-5 py-5">
          <div>
            <p className="text-muted-foreground">
              {link ? (
                // Stretched over the card
                <Link {...link} className="after:absolute after:inset-0 hover:underline">
                  {label}
                </Link>
              ) : (
                label
              )}
            </p>
            <p className="text-2xl font-bold">{formatNumber(value)}</p>
          </div>
          <span className={cn('shrink-0 rounded-lg p-2.5', TONE[tone])}>
            <Icon className="size-5" aria-hidden />
          </span>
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
        <h3 className="text-base font-semibold">{title}</h3>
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
