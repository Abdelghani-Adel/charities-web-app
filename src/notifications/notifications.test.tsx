import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { json, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { Notification } from './api'

const subject: NonNullable<Notification['subject']> = {
  name: 'سعيد',
  indigentId: 'p1',
  requestType: null,
  own: true,
  charity: null,
  note: null,
}
const news = (id: string, over: Partial<Notification>): Notification => ({
  id,
  type: 'request_rejected',
  entityId: `e-${id}`,
  isRead: false,
  createdAt: '2026-12-20T10:00:00Z',
  subject,
  ...over,
})
const rejected = news('n1', { subject: { ...subject, requestType: 'edit', note: 'Wrong ID' } })
const confirmed = news('n2', { type: 'report_confirmed', subject: { ...subject, own: false } })
const opened = news('n3', {
  type: 'case_opened',
  isRead: true,
  subject: { ...subject, name: 'Surgery', charity: { nameAr: 'النور', nameEn: 'Al Nour' } },
})

/** Keeps what was read, as the API does. */
function setUp(items: Notification[]) {
  const server = stubApi(makeUser('charity_employee'))
  const page = (shown: Notification[]) => {
    const unread = items.filter((one) => !one.isRead).length
    return json(200, {
      items: shown,
      total: shown.length,
      pageSize: 25,
      counts: { unread, read: items.length - unread },
    })
  }
  const read = (id?: string) => () => {
    items = items.map((one) => (!id || one.id === id ? { ...one, isRead: true } : one))
    return json(200, {})
  }
  server.handlers['/api/notifications/unread-count'] = () =>
    json(200, { count: items.filter((one) => !one.isRead).length })
  server.handlers['/api/notifications?page=1'] = () => page(items)
  server.handlers['/api/notifications?status=unread&page=1'] = () =>
    page(items.filter((one) => !one.isRead))
  server.handlers['POST /api/notifications/read-all'] = read()
  for (const { id } of items) server.handlers[`POST /api/notifications/${id}/read`] = read(id)
  return { server, add: (one: Notification) => (items = [one, ...items]) }
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})
afterEach(() => vi.useRealTimers())

it('lists the news with links, and marks it as read', async () => {
  setUp([rejected, confirmed, opened])
  const app = open('/charity/notifications')
  const first = await screen.findByRole('link', {
    name: /Your request to edit “سعيد” was rejected/,
  })
  expect(first).toHaveTextContent('Wrong ID')
  expect(first).toHaveAttribute('href', '/charity/requests/e-n1')
  expect(
    screen.getByRole('link', { name: /confirmed about someone your charity helped/ }),
  ).toHaveAttribute('href', '/charity/indigents/p1?tab=reports')
  expect(screen.getByRole('link', { name: /“Surgery” by Al Nour/ })).toHaveAttribute(
    'href',
    '/charity/fundraising/e-n3',
  )
  await screen.findByRole('button', { name: 'Notifications, unread: 2' })

  fireEvent.click(screen.getByRole('button', { name: 'Unread (2)' }))
  await waitFor(() => expect(app.path()).toBe('/charity/notifications?status=unread'))
  fireEvent.click(await screen.findByRole('button', { name: 'Mark all as read' }))
  await screen.findByText('No notifications match.')
  await screen.findByRole('button', { name: 'Notifications, unread: 0' })
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  await screen.findByRole('link', { name: /was rejected/ })
})

it('opens the latest from the bell, and reads the one that is followed', async () => {
  const { server } = setUp([opened, confirmed])
  server.handlers['/api/notifications?page=1'] = () =>
    json(200, {
      items: [{ ...opened, isRead: false }],
      total: 1,
      pageSize: 25,
      counts: { unread: 1, read: 0 },
    })
  const sent = vi.fn(() => json(200, {}))
  server.handlers['POST /api/notifications/n3/read'] = sent
  server.handlers['/api/fundraising/e-n3'] = () => json(404, { code: 'NOT_FOUND' })
  const app = open('/charity/employees-soon')
  const bell = await screen.findByRole('button', { name: 'Notifications, unread: 1' })
  fireEvent.keyDown(bell, { key: 'Enter' })
  const menu = within(await screen.findByRole('menu'))
  fireEvent.click(await menu.findByRole('menuitem', { name: /“Surgery” by Al Nour/ }))
  await waitFor(() => expect(app.path()).toBe('/charity/fundraising/e-n3'))
  expect(sent).toHaveBeenCalledTimes(1)
})

it('asks for the count again every minute', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { add } = setUp([])
  open('/charity')
  await screen.findByRole('button', { name: 'Notifications, unread: 0' })
  add(rejected)
  await act(() => vi.advanceTimersByTimeAsync(61_000))
  await screen.findByRole('button', { name: 'Notifications, unread: 1' })
})

it('takes admins to what waits for them, if they decide anything', async () => {
  const server = stubApi(
    makeUser('admin', { permissions: ['indigents.search', 'indigents.review'] }),
  )
  server.handlers['/api/notifications/unread-count'] = () => json(200, { count: 7 })
  open('/admin')
  expect(
    await screen.findByRole('link', { name: 'Review inbox, waiting for a decision: 7' }),
  ).toHaveAttribute('href', '/admin/inbox')
})
