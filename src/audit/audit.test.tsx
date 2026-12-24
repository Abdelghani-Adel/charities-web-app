import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { AuditEntry } from './api'

const entry = (id: string, over: Partial<AuditEntry>): AuditEntry => ({
  id,
  createdAt: '2026-12-20T10:00:00Z',
  action: 'aid.recorded',
  entityType: 'aid',
  actor: {
    id: 'u2',
    fullName: 'Mona',
    role: 'charity_owner',
    charity: { nameAr: 'جمعية الخير', nameEn: 'Al Kheir' },
  },
  hidden: false,
  subject: null,
  changes: [],
  ...over,
})

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

function setUp() {
  const server = stubApi(makeUser('super_admin'))
  server.handlers['/api/audit-log/users'] = () =>
    json(200, [
      { id: 'u2', fullName: 'Mona', charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: 'Al Kheir' } },
      { id: 'u9', fullName: 'Khaled', charity: null },
    ])
  return server
}

it('starts the next page at the top of the list, with the focus there', async () => {
  const server = setUp()
  server.handlers['/api/audit-log?page=1'] = () => listOf([entry('1', {})], 26)
  server.handlers['/api/audit-log?page=2'] = () => listOf([entry('2', {})], 26)
  open('/admin/audit')
  fireEvent.click(await screen.findByRole('button', { name: 'Next page' }))
  const status = await screen.findByText('Page 2 of 2')
  expect(status).toHaveAttribute('aria-live', 'polite')
  expect(status.closest('[data-slot=card]')).toHaveFocus()
})

it('says in words what changed, and keeps back what the reader may not see', async () => {
  const server = setUp()
  server.handlers['/api/audit-log?page=1'] = () =>
    listOf([
      entry('3', { hidden: true }),
      entry('2', {
        action: 'indigent.updated',
        entityType: 'indigent',
        subject: { nameAr: 'سعيد', nameEn: null, indigentId: 'i1' },
        changes: [
          { field: 'status', before: 'active', after: 'moved' },
          { field: 'districtId', before: null, after: { nameAr: 'الدهار', nameEn: 'Dahar' } },
        ],
      }),
      entry('1', {
        action: 'user.permissions_changed',
        entityType: 'user',
        subject: { nameAr: 'Khaled', nameEn: null },
        changes: [
          { field: 'isActive', before: false, after: true },
          { field: 'amount', before: null, after: 1500 },
          { field: 'permissions', before: null, after: ['audit.view'] },
          { field: 'madeUp', before: null, after: 'as it is' },
        ],
      }),
    ])
  open('/admin/audit')
  const rows = (await screen.findAllByRole('row')).slice(1)
  expect(rows[0]).toHaveTextContent('Details hidden, because your permissions do not cover them.')
  expect(rows[0]).toHaveTextContent('Charity owner · Al Kheir')
  expect(rows[1]).toHaveTextContent('Status: Active became→ Moved')
  expect(rows[1]).toHaveTextContent('Area: Dahar')
  expect(within(rows[1]).getByRole('link', { name: 'سعيد' })).toHaveAttribute(
    'href',
    '/admin/indigents/i1',
  )
  expect(rows[2]).toHaveTextContent('4 details')
  expect(rows[2]).toHaveTextContent('Amount: EGP 1,500')
  expect(rows[2]).toHaveTextContent('Permissions: See the audit log')
  expect(rows[2]).toHaveTextContent('madeUp: as it is')
})

it('opens the last page when the address asks for a later one', async () => {
  const server = setUp()
  server.handlers['/api/audit-log?page=50'] = () => listOf([], 40)
  server.handlers['/api/audit-log?page=2'] = () => listOf([entry('1', {})], 40)
  const app = open('/admin/audit?page=50')
  await screen.findByText('Page 2 of 2')
  expect(app.path()).toBe('/admin/audit?page=2')
})

it('keeps the page on the way back from a filter with fewer', async () => {
  const server = setUp()
  let answer = (_: Response) => {}
  server.handlers['/api/audit-log?page=2'] = () => listOf([entry('1', {})], 40)
  server.handlers['/api/audit-log?group=aid&page=1'] = () => listOf([entry('2', {})], 1)
  const app = open('/admin/audit?page=2')
  await screen.findByText('Page 2 of 2')
  fireEvent.change(screen.getByLabelText('Action'), { target: { value: 'aid' } })
  await waitFor(() => expect(screen.queryByText('Page 2 of 2')).not.toBeInTheDocument())
  await waitFor(() => expect(app.path()).toBe('/admin/audit?group=aid'))
  app.queryClient.removeQueries({ queryKey: ['audit', 'list'], type: 'inactive' })
  const real = globalThis.fetch
  globalThis.fetch = ((url: string, init: RequestInit) =>
    url.endsWith('page=2') ? new Promise<Response>((done) => (answer = done)) : real(url, init)) as typeof fetch
  window.history.back()
  // The total on screen is still that of the filter
  await waitFor(() => expect(app.path()).toBe('/admin/audit?page=2'))
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(app.path()).toBe('/admin/audit?page=2')
  answer(listOf([entry('1', {})], 40))
  await screen.findByText('Page 2 of 2')
})

it('filters by kind, user and period in the address', async () => {
  const server = setUp()
  const urls: string[] = []
  const answer = (url: string) => {
    server.handlers[url] = () => {
      urls.push(url)
      return listOf([])
    }
  }
  answer('/api/audit-log?page=1')
  answer('/api/audit-log?group=aid&page=1')
  answer('/api/audit-log?group=aid&actorId=u2&page=1')
  answer('/api/audit-log?group=aid&actorId=u2&from=2026-12-01&page=1')
  const app = open('/admin/audit?from=nonsense')
  const choose = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  await screen.findByText('Nothing has been recorded yet.')
  choose('Action', 'aid')
  await waitFor(() => expect(urls).toHaveLength(2))
  choose('User', 'u2')
  await waitFor(() => expect(urls).toHaveLength(3))
  // A year half typed is not a day yet
  choose('From', '0202-12-01')
  expect(screen.getByLabelText('From')).toHaveValue('0202-12-01')
  choose('From', '2026-12-01')
  await waitFor(() => expect(app.path()).toContain('from=2026-12-01'))
  await waitFor(() => expect(urls).toHaveLength(4))
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  await waitFor(() => expect(app.path()).toBe('/admin/audit'))
})
