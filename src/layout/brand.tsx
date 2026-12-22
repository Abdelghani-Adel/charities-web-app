import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function Brand({ tagline }: { tagline: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex rounded-[10px] bg-sidebar-primary p-2 text-sidebar-primary-foreground">
        <Heart className="size-7" aria-hidden />
      </span>
      <div>
        <b className="block text-xl leading-tight text-white">{t('app.name')}</b>
        <span className="text-xs">{tagline}</span>
      </div>
    </div>
  )
}
