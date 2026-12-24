import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})
/** As an Arabic keyboard sends it. False when the app took the key for itself */
const press = (extra: KeyboardEventInit = { ctrlKey: true }) =>
  fireEvent.keyDown(document.body, { code: 'KeyK', key: '\u0646', ...extra })

it('goes to the search box of the page', async () => {
  stubApi(makeUser('charity_owner'))
  open('/charity')
  const box = await screen.findByRole('searchbox')
  expect(press({})).toBe(true)
  expect(box).not.toHaveFocus()
  expect(press()).toBe(false)
  expect(box).toHaveFocus()
})

it('goes to the search among the beneficiaries from a page without one', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers['GET /api/indigents'] = () => listOf([])
  const { router } = open('/charity/notifications')
  await screen.findByRole('button', { name: /Unread/ })
  press({ metaKey: true })
  await waitFor(() => expect(screen.getByRole('searchbox')).toHaveFocus())
  expect(router.state.location.pathname).toBe('/charity/indigents')
})

it('leaves someone who may not search where they are', async () => {
  stubApi({ ...makeUser('charity_employee'), permissions: [] })
  const { router } = open('/charity/notifications')
  await screen.findByRole('button', { name: /Unread/ })
  press()
  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(router.state.location.pathname).toBe('/charity/notifications')
})
