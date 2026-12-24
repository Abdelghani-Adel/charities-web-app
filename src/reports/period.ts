/** The first is the default */
export const PERIODS = ['3months', 'month', 'lastMonth', 'year', 'all', 'custom'] as const
export type Period = (typeof PERIODS)[number]

/** Two calendar days (YYYY-MM-DD), both included; either may be open. */
export interface Days {
  from?: string
  to?: string
}

const DAY = 86_400_000
const toDay = (time: number) => new Date(time).toISOString().slice(0, 10)

/** The same day in an earlier month, or its last day when it is shorter. */
export function monthsBefore(day: string, months: number) {
  const [year, month, date] = day.split('-').map(Number)
  const last = new Date(Date.UTC(year, month - months, 0)).getUTCDate()
  return toDay(Date.UTC(year, month - 1 - months, Math.min(date, last)))
}

/**
 * The days a period covers, and those before it to compare with: the same part
 * of the earlier months, so that half a month is not set against a whole one.
 */
export function resolvePeriod(
  period: Period,
  custom: { from: string | null; to: string | null },
  today: string,
): Days & { before?: Required<Days> } {
  if (period === 'all') return {}
  if (period === 'custom') {
    const from = custom.from ?? undefined
    const to = custom.to ?? undefined
    if (!from || !to || from > to) return { from, to }
    const [start, end] = [Date.parse(from), Date.parse(to)]
    return { from, to, before: { from: toDay(start - (end - start) - DAY), to: toDay(start - DAY) } }
  }
  if (period === 'lastMonth') {
    const whole = (back: number) => ({
      from: `${monthsBefore(today, back).slice(0, 7)}-01`,
      to: toDay(Date.parse(`${monthsBefore(today, back - 1).slice(0, 7)}-01`) - DAY),
    })
    return { ...whole(1), before: whole(2) }
  }
  const months = { month: 1, '3months': 3, year: 12 }[period]
  const from =
    period === 'year'
      ? `${today.slice(0, 4)}-01-01`
      : `${monthsBefore(today, months - 1).slice(0, 7)}-01`
  return {
    from,
    to: today,
    before: { from: monthsBefore(from, months), to: monthsBefore(today, months) },
  }
}
