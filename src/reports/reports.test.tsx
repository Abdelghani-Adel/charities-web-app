import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { lists } from '@/test/lists'
import { makeUser } from '@/test/users'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

const DATES = 'period=custom&from=2026-10-01&to=2026-10-31'
const ASKED = 'from=2026-10-01&to=2026-10-31'
const figures = { times: 8, money: 1500, people: 5, overridden: 1 }
const summary = {
  figures,
  before: { times: 4, money: 3000, people: 5, overridden: 0 },
  categories: [{ ...lists.aidCategories[0], times: 8, money: 1500 }],
  months: [
    { month: '2026-09', times: 4, money: 3000 },
    { month: '2026-10', times: 8, money: 1500 },
  ],
}
const people = Array.from({ length: 12 }, (_, i) => ({
  id: `p${i}`,
  fullName: `Person ${i}`,
  district: null,
  times: 12 - i,
  money: 0,
  lastAid: '2026-10-05',
}))
const charities = [
  { id: 'c1', nameAr: 'النور', nameEn: 'Al Nour' },
  { id: 'c2', nameAr: 'الخير', nameEn: 'Al Kheir' },
]
const figure = (label: string) =>
  screen.getByText(label).closest('[data-slot=card]') as HTMLElement
const rowNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

it('compares the figures with the period before, and shows the months', async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers[`/api/reports/charity?${ASKED}&compareFrom=2026-08-31&compareTo=2026-09-30`] =
    () => json(200, summary)
  const app = open(`/charity/reports?${DATES}`)
  await screen.findByText('Aid by month')
  expect(figure('Times aid was given')).toHaveTextContent('Up 100% (was 4)')
  expect(figure('Total money')).toHaveTextContent('Down 50% (was 3,000)')
  expect(figure('Different people helped')).toHaveTextContent('No change')
  expect(figure('Given despite a duplicate warning')).toHaveTextContent(
    '1 (12.5%)None in the previous period',
  )
  screen.getByText('Other months, to compare')
  fireEvent.focus(screen.getByRole('button', { name: /September 2026/ }))
  screen.getByText(/^September 2026 · .*4.* · EGP 3,000$/)
  fireEvent.click(screen.getByRole('button', { name: 'Money' }))
  await waitFor(() => expect(app.path()).toContain('chart=money'))
})

it('says when the dates are the wrong way round', async () => {
  const server = stubApi(makeUser('charity_employee'))
  const none = { times: 0, money: 0, people: 0, overridden: 0 }
  for (const asked of ['from=2026-12-20&to=2026-12-01', 'from=2026-12-20&to=2026-12-20&compareFrom=2026-12-19&compareTo=2026-12-19'])
    server.handlers[`/api/reports/charity?${asked}`] = () =>
      json(200, { figures: none, categories: [], months: [] })
  const app = open('/charity/reports?period=custom&from=2026-12-20&to=2026-12-01')
  await screen.findByText(/^The From date is after the To date/)
  fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-20' } })
  await waitFor(() => expect(screen.queryByText(/^The From date is after/)).not.toBeInTheDocument())
  // Written a moment later; it must not reach the next test's address
  await waitFor(() => expect(app.path()).toContain('to=2026-12-20'))
})

it('lists the first ten people, then all, and prints every row', async () => {
  const server = stubApi(makeUser('charity_employee'))
  const asked: string[] = []
  const answer = (query: string) => {
    server.handlers[`/api/reports/charity/people?${ASKED}&${query}`] = () => {
      asked.push(query)
      return json(200, { total: 12, pageSize: 25, items: people })
    }
  }
  for (const query of ['sort=-times&page=1', 'sort=-money&page=1', 'sort=-money&whole=true'])
    answer(query)
  const printed = vi.spyOn(window, 'print').mockImplementation(() => {
    expect(rowNames()).toHaveLength(12)
    expect(document.title).toContain('Beneficiaries')
  })
  const app = open(`/charity/reports?tab=people&${DATES}`)
  await screen.findByText('Person 0')
  expect(rowNames()).toHaveLength(10)
  fireEvent.click(screen.getByRole('button', { name: 'Money (EGP)' }))
  await waitFor(() => expect(asked).toContain('sort=-money&page=1'))
  await waitFor(() => expect(app.path()).toContain('sort=-money'))

  fireEvent.click(screen.getByRole('button', { name: 'Print / save as PDF' }))
  await waitFor(() => expect(printed).toHaveBeenCalledTimes(1))
  expect(asked).toContain('sort=-money&whole=true')
  act(() => void window.dispatchEvent(new Event('afterprint')))
  await waitFor(() => expect(rowNames()).toHaveLength(10))

  fireEvent.click(screen.getByRole('button', { name: 'Show all (12)' }))
  await waitFor(() => expect(rowNames()).toHaveLength(12))
  expect(app.path()).toContain('all=true')
  expect(printed).toHaveBeenCalledTimes(1)
})

it('keeps the filters when the tab changes, but not the order', async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers[`/api/reports/charity/people?${ASKED}&sort=times&page=1`] = () => listOf([])
  server.handlers[`/api/reports/charity/records?${ASKED}&sort=-aidDate&page=1`] = () => listOf([])
  const app = open(`/charity/reports?tab=people&sort=times&${DATES}`)
  await screen.findByText('No aid in this period.')
  expect(document.title).toContain('Beneficiaries')
  const tab = screen.getByRole('tab', { name: 'Aid records' })
  fireEvent.mouseDown(tab)
  await waitFor(() => expect(app.path()).toContain('tab=records'))
  expect(app.path()).toContain('from=2026-10-01')
  expect(app.path()).not.toContain('sort=')
})

const viewer = () => {
  const server = stubApi(
    makeUser('admin', { permissions: ['indigents.search', 'reports.view_all'] }),
  )
  server.handlers['/api/reports/platform/charity-names'] = () => json(200, charities)
  return server
}

it('sets the charities side by side', async () => {
  const server = viewer()
  server.handlers[`/api/reports/platform/charities?${ASKED}`] = () =>
    json(200, [
      { ...charities[0], times: 10, people: 4, money: 5, overridden: 1 },
      { ...charities[1], times: 2, people: 2, money: 0, overridden: 1 },
    ])
  open(`/admin/reports?tab=charities&${DATES}`)
  await screen.findByText('1 (10%)')
  expect(rowNames()).toEqual(['Al Nour', 'Al Kheir'])
  // By the share of its aid, not the count
  fireEvent.click(screen.getByRole('button', { name: 'Despite a warning' }))
  await waitFor(() => expect(rowNames()).toEqual(['Al Kheir', 'Al Nour']))
})

it('puts the least reached areas first and marks them', async () => {
  const server = viewer()
  const area = { nameEn: null, times: 1, money: 0 }
  server.handlers[`/api/reports/platform/areas?${ASKED}&districtId=d1`] = () =>
    json(200, [
      { ...area, id: 'd1', nameAr: 'الدهار', listed: 10, people: 9 },
      { ...area, id: null, nameAr: '', listed: 10, people: 1 },
    ])
  open(`/admin/reports?tab=areas&${DATES}&area=d1`)
  await screen.findByText(/^Aid reached 10 of the 20 people on the list \(50%\)/)
  expect(rowNames()).toEqual(['Area not recordedFar below average', 'الدهار'])
})

it('shows who got the same from several charities, and why', async () => {
  const server = viewer()
  const aid = {
    amount: 500,
    quantity: null,
    description: null,
    notes: null,
    visibility: 'public',
    status: 'active',
    duplicateOverrideReason: null,
    category: lists.aidCategories[0],
  }
  const row = {
    id: 'p1:a1',
    times: 2,
    charities: 2,
    money: 1000,
    lastAid: '2026-10-09',
    person: { id: 'p1', fullName: 'Suad', district: null },
    category: lists.aidCategories[0],
    aid: [
      { ...aid, id: 'x1', aidDate: '2026-10-01', charity: charities[0] },
      {
        ...aid,
        id: 'x2',
        aidDate: '2026-10-09',
        charity: charities[1],
        visibility: 'private',
        duplicateOverrideReason: 'Surgery',
      },
    ],
  }
  const rest = { total: 1, pageSize: 25, people: 1, money: 1000, unexplained: 0 }
  server.handlers[`/api/reports/platform/duplicates?${ASKED}&sort=-charities&page=1`] = () =>
    json(200, { ...rest, items: [row] })
  open(`/admin/reports?tab=duplicates&${DATES}`)
  expect(await screen.findByRole('link', { name: 'Suad' })).toHaveAttribute(
    'href',
    '/admin/indigents/p1',
  )
  screen.getByText(/: Surgery$/)
  screen.getByText('Private')
  expect(screen.queryByText('No reason recorded')).not.toBeInTheDocument()
})

it('keeps the report from admins who may not see all aid', async () => {
  stubApi(makeUser('admin'))
  open('/admin/reports')
  await waitFor(() => expect(screen.queryByText('Aid by month')).not.toBeInTheDocument())
  expect(screen.queryByRole('link', { name: 'Reports' })).not.toBeInTheDocument()
})

it('names the browser tab after the open section, in the chosen language', async () => {
  stubApi(makeUser('charity_owner')).handlers['/api/charities/c1/users?page=1'] = () =>
    listOf([])
  open('/charity/employees')
  await screen.findByRole('button', { name: 'Add employee' })
  expect(document.title).toBe("Employees · Ta'awon")
  fireEvent.click(screen.getByRole('link', { name: 'Dashboard' }))
  await waitFor(() => expect(document.title).toBe("Dashboard · Ta'awon"))
  await act(() => i18n.changeLanguage('ar'))
  expect(document.title).toBe('لوحة التحكم · تعاون')
})
