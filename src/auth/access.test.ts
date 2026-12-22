import { describe, expect, it } from 'vitest'
import { visibleNav } from '@/layout/nav'
import { makeUser } from '@/test/users'
import { landingPath } from './access'

describe('landingPath', () => {
  const owner = makeUser('charity_owner')

  it.each([
    [undefined, '/charity'],
    ['/charity/aid?page=2', '/charity/aid?page=2'],
    ['/admin/users', '/charity'],
    ['/charityx', '/charity'],
    ['//evil.example/charity', '/charity'],
    ['https://evil.example', '/charity'],
  ])('%s -> %s', (requested, expected) => {
    expect(landingPath(owner, requested)).toBe(expected)
  })
})

describe('visibleNav', () => {
  const keys = (user: ReturnType<typeof makeUser>, area: 'admin' | 'charity') =>
    visibleNav(user, area).map((i) => i.key)

  it('hides employees from a charity employee', () => {
    expect(keys(makeUser('charity_owner'), 'charity')).toContain('employees')
    expect(keys(makeUser('charity_employee'), 'charity')).not.toContain('employees')
  })

  it('shows an admin only what they were granted', () => {
    expect(keys(makeUser('admin'), 'admin')).toEqual(['dashboard', 'indigents', 'fundraising'])
    expect(keys(makeUser('admin', { permissions: ['audit.view'] }), 'admin')).toContain('audit')
  })
})
