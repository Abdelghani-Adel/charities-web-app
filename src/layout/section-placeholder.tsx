import { Construction } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'

/** Stands in for a section whose screen is not built yet. */
export function SectionPlaceholder() {
  const { t } = useTranslation()
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="rounded-full bg-muted p-5 text-muted-foreground">
          <Construction className="size-8" aria-hidden />
        </span>
        <h3 className="text-base font-semibold">{t('section.soonTitle')}</h3>
        <p className="text-muted-foreground">{t('section.soonText')}</p>
      </CardContent>
    </Card>
  )
}
