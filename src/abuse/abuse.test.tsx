import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { AbuseReport } from './api'

const ID = 'b3c1f0de-5a51-4c7e-9d0a-3f1f0a2b4c5d'
const report: AbuseReport = {
  id: 'b1',
  type: 'selling_aid',
  description: 'Sold the food box',
  incidentDate: '2026-12-10',
  status: 'pending',
  createdAt: '2026-12-20T10:00:00Z',
  reviewedAt: null,
  indigent: { id: ID, fullName: 'سعيد', nationalId: '28503123100457' },
  charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: 'Al Kheir' },
  submittedBy: 'منى',
  reviewNote: null,
}
const confirmed: AbuseReport = {
  ...report,
  id: 'b2',
  status: 'confirmed',
  reviewedAt: '2026-12-21T10:00:00Z',
  charity: { id: 'c2', nameAr: 'مؤسسة النور', nameEn: 'Al Nour' },
  submittedBy: null,
}
const page = (...items: AbuseReport[]) => {
  const counts = { pending: 0, confirmed: 0, rejected: 0 }
  for (const item of items) counts[item.status]++
  return json(200, { items, total: items.length, pageSize: 25, counts })
}
const click = async (name: string | RegExp, role = 'button') =>
  fireEvent.click(await screen.findByRole(role, { name }))
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

const more = async (name: string) => {
  fireEvent.keyDown(await screen.findByRole('button', { name: 'More' }), { key: 'Enter' })
  fireEvent.click(await screen.findByRole('menuitem', { name }))
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it("reports a person from their file and shows the report there", async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers[`/api/indigents/${ID}`] = () =>
    json(200, {
      ...report.indigent,
      birthDate: '1985-03-12',
      gender: 'male',
      district: null,
      types: [],
      status: 'active',
      isFlagged: false,
      phones: [],
      maritalStatus: null,
      dependentsCount: null,
      consentGiven: true,
      createdAt: '2026-12-20T10:00:00Z',
      createdByCharity: null,
      openEdits: [],
    })
  const sent: unknown[] = []
  server.handlers['POST /api/abuse-reports'] = (body) => {
    sent.push(body)
    return sent.length === 1
      ? json(409, { code: 'CONFLICT', message: '', details: { field: 'abuseReport' } })
      : json(201, { id: 'b1' })
  }
  server.handlers[`/api/abuse-reports?indigentId=${ID}&page=1`] = () => page(report, confirmed)
  const app = open(`/charity/indigents/${ID}`)

  await more('Report abuse')
  await click('Send report')
  expect(await screen.findAllByText('This field is required.')).toHaveLength(2)
  expect(sent).toHaveLength(0)
  type(/^Type of abuse/, 'selling_aid')
  type(/^Description/, 'Sold the food box')
  await click('Send report')
  await screen.findByText(/already has a report of this type under review/)
  await click('Send report')

  await screen.findByText('Al Kheir (your charity)')
  screen.getByText('Al Nour')
  expect(app.path()).toBe(`/charity/indigents/${ID}?tab=reports`)
  expect(sent[1]).toEqual({
    indigentId: ID,
    type: 'selling_aid',
    description: 'Sold the food box',
    incidentDate: null,
  })
})

it('says which fields are required', async () => {
  stubApi(makeUser('charity_employee')).handlers[`/api/indigents/${ID}`] = () =>
    json(200, {
      ...report.indigent,
      birthDate: '1985-03-12',
      gender: 'male',
      district: null,
      types: [],
      status: 'active',
      isFlagged: false,
      phones: [],
      createdAt: '2026-12-20T10:00:00Z',
      createdByCharity: null,
      openEdits: [],
    })
  open(`/charity/indigents/${ID}`)
  await more('Report abuse')
  expect(await screen.findByLabelText(/^Type of abuse/)).toBeRequired()
  expect(screen.getByLabelText(/^Description/)).toBeRequired()
  expect(screen.getByLabelText(/^Happened on/)).not.toBeRequired()
  // Back to where it was opened from
  await click('Cancel')
  await waitFor(() => expect(screen.getByRole('button', { name: 'More' })).toHaveFocus())
})

it("lists the charity's reports and the confirmed ones, with filters in the address", async () => {
  const server = stubApi(makeUser('charity_owner'))
  const rejected = { ...report, status: 'rejected', reviewNote: 'Not enough proof' } as const
  server.handlers['/api/abuse-reports?from=own&page=1'] = () => page(report, { ...rejected, id: 'b3' })
  server.handlers['/api/abuse-reports?from=own&status=rejected&page=1'] = () => page(rejected)
  server.handlers['/api/abuse-reports?status=confirmed&page=1'] = () => page(confirmed)
  const app = open('/charity/abuse')
  await screen.findByText('Not enough proof')
  expect(screen.getByRole('link', { name: 'Find a beneficiary' })).toHaveAttribute(
    'href',
    '/charity/indigents',
  )
  await click('Rejected (1)')
  await waitFor(() => expect(app.path()).toBe('/charity/abuse?status=rejected'))
  await click('Clear filters')
  await waitFor(() => expect(app.path()).toBe('/charity/abuse'))

  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Confirmed reports in the city' }))
  await screen.findByText('Al Nour')
  expect(app.path()).toBe('/charity/abuse?tab=city')
  expect(screen.queryByRole('group', { name: 'Filter by status' })).not.toBeInTheDocument()
})

it('lets a moderator confirm or reject a report from the inbox', async () => {
  const server = stubApi(makeUser('super_admin'))
  server.handlers['/api/indigent-requests?status=pending&page=1'] = () =>
    json(200, {
      items: [],
      total: 0,
      pageSize: 25,
      counts: { pending: 0, changes_requested: 0, approved: 0, rejected: 0 },
    })
  server.handlers['/api/abuse-reports?status=pending&page=1'] = () => page(report)
  server.handlers['/api/abuse-reports/b1'] = () =>
    json(200, { ...report, others: { pending: 0, confirmed: 1, rejected: 0 } })
  server.handlers[`/api/indigents/${ID}/aid?page=1`] = () => listOf([])
  let rejected = false
  server.handlers['POST /api/abuse-reports/b1/reject'] = () => {
    rejected = true
    return new Response(null, { status: 204 })
  }
  let note: unknown
  server.handlers['POST /api/abuse-reports/b1/confirm'] = (body) => {
    note = body.note
    return new Response(null, { status: 204 })
  }
  const app = open('/admin/inbox')
  fireEvent.mouseDown(await screen.findByRole('tab', { name: 'Abuse reports (1)' }))
  await click('سعيد', 'link')
  await screen.findByText(/^Other reports about this person: 1 confirmed/)
  // What they received is read before deciding
  const history = await screen.findByRole('heading', { name: 'Aid history' })
  expect(
    history.compareDocumentPosition(screen.getByRole('button', { name: 'Confirm report' })) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
  await click('Reject report')
  await screen.findByText('Write the reason so the charity knows what to do.')
  expect(rejected).toBe(false)
  type(/^Note to the charity/, 'Checked with the seller')
  await click('Confirm report')
  const dialog = within(await screen.findByRole('dialog', { name: 'Confirm the report about سعيد?' }))
  expect(note).toBeUndefined()
  fireEvent.click(dialog.getByRole('button', { name: 'Confirm report' }))
  await waitFor(() => expect(app.path()).toBe('/admin/inbox?tab=reports'))
  expect(note).toBe('Checked with the seller')
})

it('undoes a confirmation made by mistake', async () => {
  const server = stubApi(makeUser('super_admin'))
  let now: AbuseReport = confirmed
  server.handlers['/api/abuse-reports/b2'] = () =>
    json(200, { ...now, others: { pending: 0, confirmed: 0, rejected: 0 } })
  server.handlers[`/api/indigents/${ID}/aid?page=1`] = () => listOf([])
  server.handlers['POST /api/abuse-reports/b2/withdraw'] = ({ note }) => {
    now = { ...confirmed, status: 'rejected', reviewNote: note }
    return new Response(null, { status: 204 })
  }
  open('/admin/inbox/reports/b2')
  await click('Undo confirmation')
  type(/^Reason/, 'Wrong person')
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(dialog.getByRole('button', { name: 'Undo confirmation' }))
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Undo confirmation' })).not.toBeInTheDocument(),
  )
  screen.getByText('Wrong person')
})

it('shows each reviewer only the queue they may decide', async () => {
  const server = stubApi(
    makeUser('admin', { permissions: ['indigents.search', 'abuse.moderate'] }),
  )
  server.handlers['/api/abuse-reports?status=pending&page=1'] = () => page(report)
  open('/admin/inbox')
  await screen.findByRole('link', { name: 'سعيد' })
  expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  const menu = within(screen.getByRole('navigation', { name: 'Main menu' }))
  menu.getByRole('link', { name: 'Review inbox' })
})
