import { Link, type LinkProps } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

/** Title of a page below a section's list, with the way back and the page's actions. */
export function PageHeader({
  title,
  back,
  children,
}: {
  title: ReactNode
  back: LinkProps
  children?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" size="icon-sm" asChild>
        <Link {...back} aria-label={t('common.back')}>
          <ArrowRight className="ltr:rotate-180" />
        </Link>
      </Button>
      <h1 className="me-auto text-xl font-bold text-balance shell:text-2xl">{title}</h1>
      {children}
    </div>
  )
}
