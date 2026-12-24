import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { today } from '@/aid/schemas'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { CaseDetails, Contribution, FundraisingCase } from './api'

const CASE = 'b3c1f0de-5a51-4c7e-9d0a-3f1f0a2b4c5d'
const PERSON = 'c3c1f0de-5a51-4c7e-9d0a-3f1f0a2b4c5d'
const item: CaseDetails = {
  id: CASE,
  title: 'Heart surgery',
  caseType: 'medical',
  status: 'open',
  targetAmount: 45000,
  raised: 27999.5,
  deadline: '2026-01-31',
  createdAt: '2026-01-01T10:00:00Z',
  charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: 'Al Kheir' },
  indigent: { id: PERSON, fullName: 'محمد', nationalId: '28503123100457' },
  description: 'As the hospital said',
  outcomeNote: null,
}
const gift: Contribution = {
  id: 'g1',
  amount: 5000,
  contributionDate: '2026-01-03',
  charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: 'Al Kheir' },
  sourceName: null,
  notes: 'By bank',
  own: true,
  recordedBy: 'Mona',
  recordedByCharity: { nameAr: 'جمعية الخير', nameEn: 'Al Kheir' },
  cancelledAt: null,
  cancelReason: null,
}
const donated: Contribution = {
  ...gift,
  id: 'g2',
  charity: null,
  sourceName: 'Samir',
  own: false,
  recordedBy: null,
  recordedByCharity: null,
}
const page = (...items: FundraisingCase[]) => {
  const counts = { open: 0, funded: 0, closed: 0, cancelled: 0 }
  for (const one of items) counts[one.status]++
  return json(200, { items, total: items.length, pageSize: 25, counts })
}
const click = async (name: string | RegExp, role = 'button') =>
  fireEvent.click(await screen.findByRole(role, { name }))
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

function setUp(role: Parameters<typeof makeUser>[0], over: Partial<CaseDetails> = {}) {
  const server = stubApi(makeUser(role))
  server.handlers[`/api/fundraising/${CASE}`] = () => json(200, { ...item, ...over })
  server.handlers[`/api/fundraising/${CASE}/contributions?page=1`] = () => listOf([gift, donated])
  return server
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('lists the open cases of every charity first, with filters in the address', async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers['/api/fundraising?status=open&page=1'] = () => page(item)
  server.handlers['/api/fundraising?from=own&status=open&page=1'] = () => page()
  const app = open('/charity/fundraising')
  const card = (await screen.findByRole('link', { name: 'Heart surgery' })).closest('li')!
  expect(card).toHaveTextContent('EGP 27,999.5 raised')
  // Never rounded up
  expect(card).toHaveTextContent('62% of EGP 45,000')
  expect(card).toHaveTextContent('Deadline passed')
  expect(card).toHaveTextContent('EGP 17,000.5 still needed')
  // Only owners open cases
  expect(screen.queryByText('Find a beneficiary')).not.toBeInTheDocument()

  fireEvent.change(screen.getByLabelText('Charity'), { target: { value: 'mine' } })
  await screen.findByText('No campaigns match.')
  await waitFor(() => expect(app.path()).toBe('/charity/fundraising?mine=true'))
  await click('Clear filters')
  await screen.findByRole('link', { name: 'Heart surgery' })
})

it('says how long an open campaign has left', async () => {
  const day = (days: number) =>
    new Date(Date.parse(today()) + days * 86_400_000).toISOString().slice(0, 10)
  const server = stubApi(makeUser('charity_employee'))
  const later: [string, Partial<FundraisingCase>][] = [
    ['Last day', { deadline: day(0) }],
    ['1 day left', { deadline: day(1) }],
    ['14 days left', { deadline: day(14) }],
    ['15 days left', { deadline: day(15) }],
    ['none', { deadline: null }],
    ['funded', { deadline: day(3), status: 'funded', raised: 45000 }],
  ]
  server.handlers['/api/fundraising?status=open&page=1'] = () =>
    page(...later.map(([title, over]) => ({ ...item, ...over, id: title, title })))
  open('/charity/fundraising')
  await screen.findByRole('link', { name: 'Last day' })
  const badges = later.map(([title]) => {
    const card = screen.getByRole('link', { name: title }).closest('li')!
    return [...card.querySelectorAll<HTMLElement>('[data-slot=badge]')]
      .slice(1)
      .map((badge) => `${badge.textContent} ${badge.dataset.variant}`)
  })
  expect(badges).toEqual([
    ['Last day warning'],
    ['1 day left warning'],
    ['14 days left warning'],
    ['15 days left neutral'],
    [],
    [],
  ])
  expect(screen.getByRole('link', { name: 'funded' }).closest('li')).not.toHaveTextContent('needed')
})

it('shows admins every case in a table', async () => {
  const server = stubApi(makeUser('admin'))
  server.handlers['/api/fundraising?page=1'] = () => page(item, { ...item, id: 'x', status: 'closed' })
  open('/admin/fundraising?mine=true')
  const rows = (await screen.findAllByRole('row')).slice(1)
  expect(rows).toHaveLength(2)
  expect(within(rows[0]).getByRole('link', { name: 'Heart surgery' })).toHaveAttribute(
    'href',
    `/admin/fundraising/${CASE}`,
  )
  expect(rows[1]).toHaveTextContent('Closed')
})

it('opens a case for the person it was started from', async () => {
  const server = setUp('charity_owner')
  server.handlers[`/api/indigents/${PERSON}`] = () => json(200, item.indigent)
  const sent: unknown[] = []
  server.handlers['POST /api/fundraising'] = (body) => {
    sent.push(body)
    return json(201, { id: CASE })
  }
  const app = open(`/charity/fundraising/new?for=${PERSON}`)
  await click('Publish campaign')
  expect(await screen.findAllByText('This field is required.')).toHaveLength(4)
  type(/^Campaign title/, 'Heart surgery')
  type(/^Type of campaign/, 'medical')
  type(/^Amount needed/, '٤٥٬٠٠٠')
  type(/^Deadline/, '2026-01-01')
  type(/^Description/, 'As the hospital said')
  await click('Publish campaign')
  await screen.findByText('Choose today or a later date.')
  expect(sent).toHaveLength(0)
  type(/^Deadline/, today())
  await click('Publish campaign')
  await waitFor(() => expect(app.path()).toBe(`/charity/fundraising/${CASE}`))
  expect(sent).toEqual([
    {
      indigentId: PERSON,
      title: 'Heart surgery',
      caseType: 'medical',
      targetAmount: 45000,
      deadline: today(),
      description: 'As the hospital said',
    },
  ])
})

it('records a donation and cancels a mistaken one', async () => {
  const server = setUp('charity_employee')
  const sent: unknown[] = []
  const keep = (body: unknown) => {
    sent.push(body)
    return json(201, {})
  }
  server.handlers[`POST /api/fundraising/${CASE}/contributions`] = keep
  server.handlers[`POST /api/fundraising/${CASE}/contributions/g1/cancel`] = keep
  open(`/charity/fundraising/${CASE}`)
  const rows = (await screen.findAllByRole('row')).slice(1)
  expect(rows[0]).toHaveTextContent('Al Kheir (your charity)')
  expect(rows[1]).toHaveTextContent('Donor: Samir')
  expect(rows[1]).toHaveTextContent('Platform administration')
  // Someone else's contribution, and someone else's case to manage
  expect(within(rows[1]).queryByRole('button')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Close campaign' })).not.toBeInTheDocument()

  await click('Record contribution')
  expect(screen.queryByLabelText(/^Donor's name/)).not.toBeInTheDocument()
  type(/^Given by/, 'donor')
  type(/^Donor's name/, 'Samir')
  type(/^Amount/, '0')
  await click('Save contribution')
  await screen.findByText('Enter a number above zero.')
  type(/^Amount/, '5000')
  await click('Save contribution')
  await screen.findByText('Contribution recorded.')

  await click('Cancel')
  type(/^Reason/, 'Wrong case')
  await click('Cancel contribution')
  await screen.findByText('Contribution cancelled.')
  expect(sent).toEqual([
    {
      source: 'donor',
      sourceName: 'Samir',
      amount: 5000,
      contributionDate: today(),
      notes: '',
    },
    { reason: 'Wrong case' },
  ])
})

it('lets the owner close the case, and offers nothing once it ended', async () => {
  const server = setUp('charity_owner')
  const sent: unknown[] = []
  server.handlers[`POST /api/fundraising/${CASE}/close`] = (body) => {
    sent.push(body)
    server.handlers[`/api/fundraising/${CASE}`] = () =>
      json(200, { ...item, status: 'cancelled', outcomeNote: 'He travelled' })
    return json(200, {})
  }
  open(`/charity/fundraising/${CASE}`)
  await click('Close campaign')
  type(/^Outcome/, 'cancelled')
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(dialog.getByRole('button', { name: 'Close campaign' }))
  await screen.findByText('This field is required.')
  type(/^Closing note/, 'He travelled')
  fireEvent.click(dialog.getByRole('button', { name: 'Close campaign' }))
  await screen.findByText('He travelled')
  expect(sent).toEqual([{ outcome: 'cancelled', note: 'He travelled' }])
  for (const name of ['Record contribution', 'Close campaign', 'Cancel'])
    await waitFor(() => expect(screen.queryByRole('button', { name })).not.toBeInTheDocument())
})

it("keeps another charity's owner away from changing the case", async () => {
  setUp('charity_owner', { charity: { id: 'c2', nameAr: 'مؤسسة النور', nameEn: 'Al Nour' } })
  const app = open(`/charity/fundraising/${CASE}`)
  await screen.findByRole('button', { name: 'Record contribution' })
  expect(screen.queryByRole('link', { name: 'Edit campaign' })).not.toBeInTheDocument()
  await app.router.navigate({ to: '/charity/fundraising/$caseId/edit', params: { caseId: CASE } })
  await waitFor(() => expect(screen.queryByLabelText(/^Campaign title/)).not.toBeInTheDocument())
  expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
})
