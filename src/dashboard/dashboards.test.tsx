import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

const tile = (label: string) => screen.getByText(label).closest('[data-slot=card]') as HTMLElement

it("shows a charity its figures, latest aid and news", async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers['/api/dashboard/charity'] = () =>
    json(200, {
      people: 1312,
      aidThisMonth: 86,
      latestAid: [
        {
          id: 'a1',
          createdAt: '2026-12-20T10:00:00Z',
          amount: 1500,
          visibility: 'private',
          category: { nameAr: 'مال', nameEn: 'Money' },
          indigent: { id: 'p1', fullName: 'فاطمة' },
          recordedBy: 'منى',
        },
      ],
      requests: {
        pending: 2,
        toComplete: 1,
      },
    })
  open('/charity')
  await screen.findByText('1,312')
  expect(tile('Aid this month')).toHaveTextContent('86')
  expect(screen.getByRole('link', { name: 'Requests to complete' })).toHaveAttribute(
    'href',
    '/charity/requests?status=changes_requested',
  )
  screen.getByText('Money · EGP 1,500 · 20 Dec 2026 · منى')
  // The news has a place of its own
  await screen.findByText('No notifications yet.')
})

it('shows the shape of the figures while they load', async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers['/api/dashboard/charity'] = () => new Promise<Response>(() => {}) as never
  open('/charity')
  // The rest of the page is there to use
  await screen.findByRole('searchbox')
  expect(screen.getByText('Loading').closest('[role=status]')).not.toBeNull()
  expect(document.querySelectorAll('[role=status] [data-slot=card]')).toHaveLength(7)
})

it('looks someone up from the home page without putting the text in the address', async () => {
  const server = stubApi(makeUser('charity_employee'))
  // The search works while the figures do not
  server.handlers['/api/dashboard/charity'] = () => json(500, { code: 'INTERNAL' })
  const asked: string[] = []
  server.handlers['POST /api/indigents/search'] = ({ q }) => {
    asked.push(q)
    return listOf([])
  }
  const app = open('/charity')
  const box = await screen.findByRole('searchbox')
  fireEvent.change(box, { target: { value: ' سعيد ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
  await waitFor(() => expect(asked).toEqual(['سعيد']))
  expect(app.path()).toBe('/charity/indigents')
})

it('shows an admin the waiting work their permissions cover', async () => {
  const server = stubApi(
    makeUser('admin', { permissions: ['indigents.search', 'indigents.review'] }),
  )
  const figures = {
    charities: 18,
    people: 4862,
    flagged: 12,
    aidThisMonth: 1240,
    overridden: 21,
    overriddenArea: { nameAr: 'الدهار', nameEn: 'Dahar' },
    requests: [
      { type: 'add', count: 4, oldest: '2026-12-20T10:00:00Z' },
      { type: 'edit', count: 2, oldest: '2026-12-21T10:00:00Z' },
    ],
    reports: null,
  }
  server.handlers['/api/dashboard/platform'] = () => json(200, figures)
  open('/admin')
  await screen.findByText('4,862')
  expect(tile('Waiting for review')).toHaveTextContent('6')
  // Private aid is not in the count for this admin, and the label says so
  expect(tile('Public aid this month')).toHaveTextContent('1,240')
  expect(within(tile('Active charities')).queryByRole('link')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: /^Add\s*4$/ })).toHaveAttribute('href', '/admin/inbox?type=add')
  screen.getByText('Oldest from 20 Dec 2026')
  screen.getByText('Dahar')
  expect(screen.queryByText('Latest changes')).not.toBeInTheDocument()
})

it('hides the waiting work from an admin who decides nothing', async () => {
  stubApi(makeUser('admin'))
  open('/admin')
  await screen.findByText('Active charities')
  expect(screen.queryByText('Waiting for review')).not.toBeInTheDocument()
  expect(screen.queryByText('Open the inbox')).not.toBeInTheDocument()
})
