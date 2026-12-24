import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import i18n from './i18n'
import { api } from './lib/api'
import { json, open, stubApi } from './test/app'
import { makeUser } from './test/users'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('guards', () => {
  it('sends a visitor to login and keeps the target', async () => {
    stubApi(null)
    const app = open('/charity/fundraising')
    await screen.findByRole('heading', { name: 'Sign in' })
    expect(app.path()).toBe('/login?redirect=%2Fcharity%2Ffundraising')
  })

  it('sends a user with a temporary password to change it', async () => {
    stubApi(makeUser('super_admin', { mustChangePassword: true }))
    const app = open('/admin')
    await screen.findByText(/set by the administration/)
    expect(app.path()).toMatch(/^\/change-password/)
  })

  it.each([
    ['another area', '/admin/users', makeUser('charity_owner')],
    ['a section without the permission', '/charity/employees', makeUser('charity_employee')],
    ['an admin section that was not granted', '/admin/audit', makeUser('admin')],
  ])('refuses %s inside the shell', async (_, path, user) => {
    stubApi(user)
    open(path)
    await screen.findByText('You do not have access')
    expect(screen.getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument()
  })

  it('shows not found for an unknown section', async () => {
    stubApi(makeUser('super_admin'))
    open('/admin/nothing')
    await screen.findByText('Page not found')
  })

  it('offers a retry when the API is down', async () => {
    stubApi(null).handlers['/api/auth/me'] = () => new Response('', { status: 502 })
    open('/admin')
    // The first failure is retried after a second
    await screen.findByText('Could not reach the server', {}, { timeout: 4000 })
  })
})

it('takes the keyboard past the menu', async () => {
  stubApi(makeUser('super_admin'))
  const app = open('/admin')
  const skip = await screen.findByRole('link', { name: 'Skip to content' })
  expect(document.querySelector('a, button')).toBe(skip)
  fireEvent.click(skip)
  expect(screen.getByRole('main')).toHaveFocus()
  expect(app.path()).toBe('/admin')
})

describe('login', () => {
  const fill = (username: string, password: string) => {
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: username } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  }

  it('asks for both fields before calling the API', async () => {
    stubApi(null)
    open('/login')
    await screen.findByRole('heading', { name: 'Sign in' })
    fill('', '')
    await screen.findByText('Enter your username.')
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
  })

  it('shows the refusal, then signs in and returns to the target', async () => {
    const server = stubApi(null)
    server.handlers['/api/auth/login'] = (body) => {
      if (body.password !== 'right') return json(401, { code: 'INVALID_CREDENTIALS', message: '' })
      server.user = makeUser('charity_owner')
      return json(200, { mustChangePassword: false })
    }
    const app = open('/charity/fundraising')
    await screen.findByRole('heading', { name: 'Sign in' })
    fill('tester', 'wrong')
    await screen.findByText('Wrong username or password.')
    fill('tester', 'right')
    await screen.findByRole('navigation', { name: 'Main menu' })
    expect(app.path()).toBe('/charity/fundraising')
  })
})

it('closes the phone menu with its button', async () => {
  stubApi(makeUser('super_admin'))
  open('/admin')
  fireEvent.click(await screen.findByRole('button', { name: 'Open menu' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Close menu' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

describe('session', () => {
  it('changes a temporary password and enters the app', async () => {
    const server = stubApi(makeUser('super_admin', { mustChangePassword: true }))
    server.handlers['/api/auth/change-password'] = () => {
      server.user = makeUser('super_admin')
      return new Response(null, { status: 204 })
    }
    const app = open('/admin/audit')
    const set = async (label: string, value: string) =>
      fireEvent.change(await screen.findByLabelText(label), { target: { value } })
    await set('Current password', 'temporary-pass')
    await set('New password', 'a-new-password')
    await set('Confirm new password', 'a-new-passwor')
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    await screen.findByText('The passwords do not match.')
    await set('Confirm new password', 'a-new-password')
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    await waitFor(() => expect(app.path()).toBe('/admin/audit'))
  })

  it('returns to login when the API says the session ended', async () => {
    const server = stubApi(makeUser('super_admin'))
    const app = open('/admin')
    await screen.findByText('Welcome, Test User')
    server.user = null
    server.handlers['/api/charities'] = () => json(401, { code: 'UNAUTHENTICATED', message: '' })
    await app.queryClient
      .fetchQuery({ queryKey: ['charities'], queryFn: () => api.get('/charities') })
      .catch(() => undefined)
    await screen.findByRole('heading', { name: 'Sign in' })
  })

  it('signs out', async () => {
    const server = stubApi(makeUser('super_admin'))
    server.handlers['/api/auth/logout'] = () => {
      server.user = null
      return new Response(null, { status: 204 })
    }
    const app = open('/admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
    await screen.findByRole('heading', { name: 'Sign in' })
    expect(app.path()).toBe('/login')
  })
})

it('has one main heading on a page, and skips no level', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers['POST /api/indigents/search'] = () => json(200, { items: [], total: 0, pageSize: 25 })
  const levels = () =>
    screen.getAllByRole('heading').map((heading) => Number(heading.tagName.slice(1)))
  const app = open('/charity')
  for (const [path, title] of [
    ['/charity', 'Welcome, Test User'],
    ['/charity/indigents', 'Beneficiaries'],
    ['/charity/aid/new', 'Record aid'],
  ]) {
    await act(() => app.router.navigate({ to: path }))
    await screen.findByRole('heading', { level: 1, name: title })
    await waitFor(() => expect(levels().filter((level) => level === 1)).toHaveLength(1))
    expect(levels()[0]).toBe(1)
    levels().reduce((before, level) => {
      expect(level).toBeLessThanOrEqual(before + 1)
      return level
    })
  }
})
