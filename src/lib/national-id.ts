import { toLatinDigits } from './text'

const GOVERNORATES =
  /^(0[1-4]|1[1-9]|2[1-9]|3[1-5]|88)$/

export const cleanNationalId = (value: string) => toLatinDigits(value).replace(/\s/g, '')

/**
 * Birth date and gender from an Egyptian National ID, or null when it is not
 * valid. Same rules as the API (backend-core: indigents/national-id.ts).
 */
export function readNationalId(
  value: string,
): { birthDate: string; gender: 'male' | 'female' } | null {
  const parts = /^([23])(\d\d)(\d\d)(\d\d)(\d\d)\d{3}(\d)\d$/.exec(cleanNationalId(value))
  if (!parts) return null
  const [, century, yy, mm, dd, governorate, genderDigit] = parts
  if (!GOVERNORATES.test(governorate)) return null
  const birthDate = `${century === '2' ? '19' : '20'}${yy}-${mm}-${dd}`
  const date = new Date(`${birthDate}T00:00:00Z`)
  if (
    Number.isNaN(date.getTime()) ||
    !date.toISOString().startsWith(birthDate) ||
    date.getTime() > Date.now()
  )
    return null
  return { birthDate, gender: Number(genderDigit) % 2 ? 'male' : 'female' }
}

/** Full years since a birth date (YYYY-MM-DD). */
export function ageOn(birthDate: string, today = new Date()) {
  const [year, month, day] = birthDate.split('-').map(Number)
  const hadBirthday =
    today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day)
  return today.getFullYear() - year - (hadBirthday ? 0 : 1)
}
