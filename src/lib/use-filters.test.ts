import { expect, it } from 'vitest'
import { isDay } from './use-filters'

it('knows a day that exists', () => {
  for (const day of ['2026-12-31', '2028-02-29']) expect(isDay(day)).toBe(true)
  for (const text of ['2026-02-30', '2026-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '0202-01-01', '2026-1-1', ''])
    expect(isDay(text)).toBe(false)
})
