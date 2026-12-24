import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

export const SUPPORTED_LANGUAGES = ['ar', 'en'] as const
export type Language = (typeof SUPPORTED_LANGUAGES)[number]

const locales = {
  ar: () => import('./locales/ar.json'),
  en: () => import('./locales/en.json'),
}

/** Keep the page title and <html lang/dir> in sync so Tailwind logical classes and shadcn RTL flip correctly. */
function applyDocumentDirection(lng: string) {
  const lang: Language = lng.startsWith('en') ? 'en' : 'ar'
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.title = i18n.t('app.name')
}

i18n.on('languageChanged', applyDocumentDirection)

/** Settles once the texts are here; nothing can be drawn before. */
export const ready = i18n
  .use(LanguageDetector)
  .use({
    type: 'backend',
    init: () => undefined,
    // Only the language in use is downloaded
    read: (language: Language, _namespace: string) => locales[language]().then((file) => file.default),
  })
  .use(initReactI18next)
  .init({
    // None, or it would be downloaded as well; both files have the same keys (indigents.test.tsx checks it)
    fallbackLng: false,
    supportedLngs: SUPPORTED_LANGUAGES,
    interpolation: { escapeValue: false },
    // Arabic first (FR-A6): index.html says so to whoever has not chosen
    detection: { order: ['localStorage', 'htmlTag'], caches: ['localStorage'] },
  })

export default i18n
