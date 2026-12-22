import { useTranslation } from 'react-i18next'

export function useToggleLanguage() {
  const { i18n } = useTranslation()
  return () => void i18n.changeLanguage(i18n.language === 'ar' ? 'en' : 'ar')
}
