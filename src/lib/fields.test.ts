import { expect, it } from 'vitest'
import { distributionSchema } from '@/distributions/schemas'
import i18n from '@/i18n'
import { indigentSchema } from '@/indigents/schemas'
import { ApiError } from './api'
import { errorKey } from './error-key'
import { amount } from './fields'

const problem = (schema: { safeParse: (value: unknown) => unknown }, value: unknown) =>
  (schema.safeParse(value) as { error?: { issues: { message: string }[] } }).error?.issues[0].message

it('says what is wrong with an amount', () => {
  const price = amount(0.01, 9_999_999)
  for (const fine of ['', '1', '0.07', '1.15', '١٬٥٠٠٫٥', '9999999']) expect(problem(price, fine)).toBeUndefined()
  expect(problem(price, '0')).toBe('validation.aidValue')
  expect(problem(price, 'ten')).toBe('validation.aidValue')
  expect(problem(price, '10000000')).toBe('validation.tooMuch')
  expect(problem(price, '10.005')).toBe('validation.decimals')
  expect(problem(amount(0, 5), '0')).toBeUndefined()
  expect(problem(amount(0, 5), '-1')).toBe('validation.number')
})

it('takes the phones the registry takes', () => {
  const { phone, otherPhone } = indigentSchema.shape
  for (const fine of ['010 7777 3333', '+20 100 777 3333', '٠١٠٧٧٧٧٣٣٣٣', '123456789012345'])
    expect(problem(phone, fine)).toBeUndefined()
  expect(problem(phone, '')).toBe('validation.required')
  for (const wrong of ['12345678901234567', '1 2 3 4', '010-abc'])
    expect(problem(phone, wrong)).toBe('validation.phone')
  expect(problem(otherPhone, '')).toBeUndefined()
  expect(problem(otherPhone, '12345678901234567')).toBe('validation.phone')
})

it('questions a mistyped year', () => {
  const { date } = distributionSchema.shape
  expect(problem(date, '2026-12-20')).toBeUndefined()
  for (const wrong of ['0202-12-20', '1999-12-31', '2100-01-01', '20266-01-01'])
    expect(problem(date, wrong)).toBe('validation.year')
  expect(problem(date, '')).toBe('validation.required')
})

it('does not call a refused value an unexpected error', async () => {
  await i18n.changeLanguage('en')
  expect(errorKey(new ApiError(400, 'VALIDATION_FAILED'))).toBe('errors.VALIDATION_FAILED')
})
