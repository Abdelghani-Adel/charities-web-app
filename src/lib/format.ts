import i18n from '@/i18n'

// Latin digits in both languages, as in the prototype
const locale = () => (i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB')

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(new Date(iso))

/** A calendar day such as a birth date (YYYY-MM-DD), the same in every time zone. */
export const formatDay = (day: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day))

/** How long before `today` a day was, both YYYY-MM-DD: "yesterday", "36 days ago", "5 months ago" */
export function formatDaysAgo(day: string, today: string) {
  const [y, m, d] = day.split('-').map(Number)
  const [year, month, date] = today.split('-').map(Number)
  const months = (year - y) * 12 + month - m - (date < d ? 1 : 0)
  const ago = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' })
  if (months < 2) return ago.format((Date.parse(day) - Date.parse(today)) / 86_400_000, 'day')
  return months < 24 ? ago.format(-months, 'month') : ago.format(-Math.floor(months / 12), 'year')
}

/** A month (YYYY-MM) */
export const formatMonth = (month: string) =>
  new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01`),
  )

/** The same without its year, where that is written elsewhere */
export const formatMonthName = (month: string) =>
  new Intl.DateTimeFormat(locale(), { month: 'short', timeZone: 'UTC' }).format(
    new Date(`${month}-01`),
  )

/** Rounded, such as 4.6K, for charts */
export const formatCompact = (value: number) =>
  new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(value)

export const formatNumber = (value: number) => new Intl.NumberFormat(locale()).format(value)

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )
