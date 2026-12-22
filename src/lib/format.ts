import i18n from '@/i18n'

// Latin digits in both languages, as in the prototype
const locale = () => (i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB')

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(new Date(iso))

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )
