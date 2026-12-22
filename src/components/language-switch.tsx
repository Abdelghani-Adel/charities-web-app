import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useToggleLanguage } from '@/i18n/use-toggle-language'

export function LanguageSwitch({ className }: { className?: string }) {
  const { t } = useTranslation()
  const toggle = useToggleLanguage()
  return (
    <Button variant="outline" size="sm" className={className} onClick={toggle}>
      {t('common.otherLanguage')}
    </Button>
  )
}
