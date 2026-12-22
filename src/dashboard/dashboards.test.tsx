import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { lists } from '@/test/lists'
import { makeUser } from '@/test/users'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

const tile = (label: string) => screen.getByText(label).closest('[data-slot=card]') as HTMLElement

it("shows a charity its figures, latest aid and requests' answers", async () => {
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
        answered: [
          {
            id: 'r1',
            type: 'add',
            status: 'changes_requested',
            fullName: 'نادية',
            fields: [],
            reviewedAt: '2026-12-21T10:00:00Z',
            reviewNote: 'Which address?',
          },
        ],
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
  expect(screen.getByRole('link', { name: 'نادية' })).toHaveAttribute('href', '/charity/requests/r1')
  screen.getByText('Which address?')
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

it("adds up the charity's aid, filters it in the address and prints", async () => {
  const server = stubApi(makeUser('charity_employee'))
  const category = lists.aidCategories[0]
  const empty = { times: 0, money: 0, people: 0, overridden: 0, categories: [], months: [] }
  server.handlers['/api/reports/charity?'] = () =>
    json(200, {
      times: 4,
      money: 300.5,
      people: 3,
      overridden: 1,
      categories: [
        { id: 'k1', nameAr: 'غذاء', nameEn: 'Food', times: 3, money: 0 },
        { id: 'k2', nameAr: 'مال', nameEn: 'Rent help', times: 1, money: 300.5 },
      ],
      months: [
        { month: '2026-11', times: 4, money: 300.5 },
        { month: '2026-12', times: 0, money: 0 },
      ],
    })
  server.handlers[`/api/reports/charity?categoryId=${category.id}`] = () => json(200, empty)
  const print = vi.fn()
  vi.stubGlobal('print', print)
  const app = open('/charity/reports')
  expect((await screen.findByText('Food')).closest('li')).toHaveTextContent('Food3 aid records')
  expect(screen.getByText('Rent help').closest('li')).toHaveTextContent('1 aid record · EGP 300.5')
  screen.getByText('December 2026')
  expect(document.title).toBe('Aid report of Al Kheir')
  fireEvent.click(screen.getByRole('button', { name: 'Print / save as PDF' }))
  expect(print).toHaveBeenCalledOnce()

  fireEvent.change(screen.getByLabelText('Category'), { target: { value: category.id } })
  await screen.findByText('No aid matches your filters.')
  await waitFor(() => expect(app.path()).toBe(`/charity/reports?category=${category.id}`))
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  await screen.findByText('Food')
  await waitFor(() => expect(app.path()).toBe('/charity/reports'))
})
