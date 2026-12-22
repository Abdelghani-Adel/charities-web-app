import { Link, type LinkProps } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

/** Title of a page below a section's list, with the way back. */
export function PageHeader({ title, back }: { title: string; back: LinkProps }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="icon-sm" asChild>
        <Link {...back} aria-label={t('common.back')}>
          <ArrowRight className="ltr:rotate-180" />
        </Link>
      </Button>
      <h1 className="text-lg font-bold">{title}</h1>
    </div>
  )
}
