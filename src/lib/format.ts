import i18n from '@/i18n'

// Latin digits in both languages, as in the prototype
const locale = () => (i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB')

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(new Date(iso))

/** A calendar day such as a birth date (YYYY-MM-DD), the same in every time zone. */
export const formatDay = (day: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day))

export const formatNumber = (value: number) => new Intl.NumberFormat(locale()).format(value)

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )
