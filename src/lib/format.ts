import i18n from '@/i18n'

// Latin digits in both languages, as in the prototype
const locale = () => (i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB')

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(new Date(iso))

/** A calendar day such as a birth date (YYYY-MM-DD), the same in every time zone. */
export const formatDay = (day: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day))

/** A month (YYYY-MM) */
export const formatMonth = (month: string) =>
  new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01`),
  )

export const formatNumber = (value: number) => new Intl.NumberFormat(locale()).format(value)

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )
