import { expect, it } from 'vitest'
import { monthsBefore, resolvePeriod } from './period'

const open = { from: null, to: null }

it('keeps to the last day of a shorter month', () => {
  expect(monthsBefore('2026-03-31', 1)).toBe('2026-02-28')
  expect(monthsBefore('2026-01-15', 2)).toBe('2025-11-15')
  expect(monthsBefore('2024-02-29', 12)).toBe('2023-02-28')
})

it('compares each period with the same part of the one before', () => {
  expect(resolvePeriod('month', open, '2026-12-23')).toEqual({
    from: '2026-12-01',
    to: '2026-12-23',
    before: { from: '2026-11-01', to: '2026-11-23' },
  })
  expect(resolvePeriod('3months', open, '2026-01-31')).toEqual({
    from: '2025-11-01',
    to: '2026-01-31',
    before: { from: '2025-08-01', to: '2025-10-31' },
  })
  expect(resolvePeriod('year', open, '2026-12-23').before).toEqual({
    from: '2025-01-01',
    to: '2025-12-23',
  })
})

it('takes the whole of last month, against the whole month before it', () => {
  expect(resolvePeriod('lastMonth', open, '2026-03-31')).toEqual({
    from: '2026-02-01',
    to: '2026-02-28',
    before: { from: '2026-01-01', to: '2026-01-31' },
  })
  expect(resolvePeriod('lastMonth', open, '2026-01-05')).toEqual({
    from: '2025-12-01',
    to: '2025-12-31',
    before: { from: '2025-11-01', to: '2025-11-30' },
  })
})

it('compares chosen dates with as many days before them', () => {
  expect(
    resolvePeriod('custom', { from: '2026-03-01', to: '2026-03-10' }, '2026-12-23').before,
  ).toEqual({ from: '2026-02-19', to: '2026-02-28' })
  expect(resolvePeriod('custom', { from: '2026-03-01', to: null }, '2026-12-23')).toEqual({
    from: '2026-03-01',
    to: undefined,
  })
  expect(resolvePeriod('all', open, '2026-12-23')).toEqual({})
})
