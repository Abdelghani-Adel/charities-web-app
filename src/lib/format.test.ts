import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { formatDaysAgo } from './format'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('says how long ago a day was', () => {
  for (const [day, text] of [
    ['2026-12-24', 'today'],
    ['2026-12-23', 'yesterday'],
    ['2026-11-18', '36 days ago'],
    ['2026-10-25', '60 days ago'],
    ['2026-10-24', '2 months ago'],
    ['2025-12-25', '11 months ago'],
    ['2025-12-24', '12 months ago'],
    ['2024-12-25', '23 months ago'],
    ['2024-12-24', '2 years ago'],
    ['2023-12-25', '2 years ago'],
  ])
    expect(formatDaysAgo(day, '2026-12-24'), day).toBe(text)
})
