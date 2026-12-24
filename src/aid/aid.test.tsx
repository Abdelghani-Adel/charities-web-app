import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import type { AidRequest, IndigentRow } from '@/indigents/api'
import { json, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { Aid } from './api'

const person = (id: string, fullName: string): IndigentRow => ({
  id,
  fullName,
  nationalId: '28503123100457',
  birthDate: '1985-03-12',
  gender: 'male',
  district: null,
  types: [],
  status: 'active',
  isFlagged: false,
})
const PEOPLE = [person('p1', 'سعيد'), person('p2', 'هدى'), person('p3', 'كريم')]

const given: Aid = {
  id: 'x1',
  aidDate: '2026-12-11',
  amount: 500,
  quantity: null,
  description: 'إيجار',
  notes: null,
  visibility: 'public',
  duplicateOverrideReason: null,
  status: 'active',
  cancelReason: null,
  category: { id: 'a1', nameAr: 'مال', nameEn: 'Money' },
  charity: { id: 'c2', nameAr: 'مؤسسة النور', nameEn: 'Al Nour' },
  locked: false,
  request: null,
}
const page = (items: unknown[]) => json(200, { items, total: items.length, pageSize: 25, money: 0 })

const click = async (name: string | RegExp, role = 'button') =>
  fireEvent.click(await screen.findByRole(role, { name }))
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('records aid for several people from the home page, deciding on each warning', async () => {
  const server = stubApi(makeUser('charity_employee'))
  const sent: Record<string, unknown>[] = []
  server.handlers['POST /api/indigents/search'] = () => page(PEOPLE)
  server.handlers['POST /api/aid'] = (body) => {
    sent.push(body)
    if (sent.length === 1) {
      const warnings = ['p1', 'p2'].map((indigentId) => ({ indigentId, aid: [given] }))
      return json(409, { code: 'DUPLICATE_AID', message: '', details: { days: 30, warnings } })
    }
    return json(201, {
      records: [
        { id: 'n1', indigentId: 'p1', warned: true },
        { id: 'n3', indigentId: 'p3', warned: false },
      ],
    })
  }
  open('/charity')
  await click('Record aid', 'link')

  await click('Save aid')
  await screen.findByText('Choose at least one beneficiary.')
  expect(await screen.findAllByText('This field is required.')).toHaveLength(2)
  await click('Select everyone on this page', 'checkbox')
  screen.getByText('3 beneficiaries chosen')
  type(/^Category/, 'a1')
  type(/^Amount for each person/, '٠')
  await click('Save aid')
  await screen.findByText('Enter a number above zero.')
  type(/^Amount for each person/, '١٬٥٠٠')
  await click('Save aid')

  const dialog = within(await screen.findByRole('dialog'))
  dialog.getByText('Similar recent aid for 2 of 3')
  const first = within(dialog.getByRole('region', { name: 'سعيد' }))
  first.getByText('Al Nour')
  fireEvent.click(
    within(dialog.getByRole('region', { name: 'هدى' })).getByRole('radio', { name: 'Leave out' }),
  )
  fireEvent.click(dialog.getByRole('button', { name: 'Save for 2 people' }))
  expect(sent).toHaveLength(1) // a reason is missing
  fireEvent.change(first.getByRole('textbox'), { target: { value: 'Large family' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Save for 2 people' }))

  await screen.findByText('2 aid records were saved, one for each person.')
  expect(sent[0]).toMatchObject({ categoryId: 'a1', value: 1500, visibility: 'public' })
  expect(sent[1].people).toEqual([
    { indigentId: 'p1', reason: 'Large family' },
    { indigentId: 'p3' },
  ])
  expect(screen.getByText('Left out').nextSibling).toHaveTextContent('هدى')
})

it('has a save button beside the list, with how many are chosen', async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers['POST /api/indigents/search'] = () => page(PEOPLE)
  let sent: Record<string, unknown> = {}
  server.handlers['POST /api/aid'] = (body) => {
    sent = body
    return json(201, { records: [{ id: 'n1', indigentId: 'p1', warned: false }] })
  }
  open('/charity/aid/new')
  const box = await screen.findByRole('checkbox', { name: 'سعيد' })
  expect(screen.getAllByRole('button', { name: /^Save aid/ })).toHaveLength(1)
  fireEvent.click(box)
  type(/^Category/, 'a1')
  type(/^Amount for each person/, '50')
  await click('Save aid (1)')
  await screen.findByText(/aid record was saved|aid records were saved|was saved/)
  expect(sent.people).toEqual([{ indigentId: 'p1' }])
})

it("starts from a person's file, which shows what they received", async () => {
  const id = 'b3c1f0de-5a51-4c7e-9d0a-3f1f0a2b4c5d'
  const server = stubApi(makeUser('charity_owner'))
  server.handlers[`/api/indigents/${id}`] = () =>
    json(200, {
      ...person(id, 'سعيد'),
      phones: ['01012345678'],
      maritalStatus: null,
      dependentsCount: null,
      createdAt: '2026-12-20T10:00:00Z',
      createdByCharity: null,
      openEdits: [],
    })
  server.handlers[`/api/indigents/${id}/aid?page=1`] = () =>
    page([
      given,
      { ...given, id: 'x2', visibility: 'private', charity: { id: 'c1', nameAr: 'جمعية الخير' } },
    ])
  const app = open(`/charity/indigents/${id}`)
  await screen.findByText('01012345678')
  await screen.findByText('Last aid')
  screen.getByText(/^Money · /)
  screen.getByText('11 Dec 2026 · Al Nour')
  fireEvent.click(screen.getByRole('button', { name: 'See all aid' }))
  await screen.findByText('Al Nour')
  expect(screen.queryByText('01012345678')).not.toBeInTheDocument()
  expect(app.path()).toBe(`/charity/indigents/${id}?tab=aids`)
  screen.getByText('جمعية الخير (your charity)')
  await click('Record aid', 'link')
  await screen.findByText('1 beneficiary chosen')
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
})

it("corrects and cancels the charity's own aid", async () => {
  const server = stubApi(makeUser('charity_owner'))
  const own = { ...given, charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: 'Al Kheir' } }
  const row = { ...own, indigent: { id: 'p1', fullName: 'سعيد' }, recordedBy: 'منى' }
  const gone = { ...row, id: 'x9', status: 'cancelled', cancelReason: 'Wrong person' }
  server.handlers['/api/aid?page=1'] = () =>
    json(200, { items: [row, gone], total: 2, pageSize: 25, money: 500, cancelled: 1 })
  const sent: Record<string, unknown>[] = []
  server.handlers['PUT /api/aid/x1'] = (body) => {
    sent.push(body)
    return body.reason || body.aidDate === '2026-12-11'
      ? new Response(null, { status: 204 })
      : json(409, {
          code: 'DUPLICATE_AID',
          message: '',
          details: { days: 30, warnings: [{ indigentId: 'p1', aid: [given] }] },
        })
  }
  let cancelled: unknown
  server.handlers['POST /api/aid/x1/cancel'] = (body) => {
    cancelled = body
    return new Response(null, { status: 204 })
  }
  open('/charity/aid')
  await screen.findByText('2 aid records · EGP 500 in money · 1 cancelled')
  screen.getByText('Wrong person')

  // Only the active one can be changed
  await click('Correct')
  type(/^Amount \(EGP\)/, '450')
  type(/^Date/, '2026-12-01')
  await click('Save changes')
  const similar = within(await screen.findByRole('region', { name: 'Similar recent aid' }))
  similar.getByText('Al Nour')
  await click('Save changes')
  await similar.findByText('This field is required.')
  expect(sent).toHaveLength(1)
  // The warning belongs to that date only
  type(/^Date/, '2026-12-11')
  expect(screen.queryByRole('region', { name: 'Similar recent aid' })).not.toBeInTheDocument()
  type(/^Date/, '2026-12-01')
  type(/^Reason to continue/, 'Urgent')
  await click('Save changes')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(sent[1]).toMatchObject({ value: 450, aidDate: '2026-12-01', reason: 'Urgent' })

  await click('Cancel')
  await click('Cancel the aid')
  await screen.findByText('This field is required.')
  expect(cancelled).toBeUndefined()
  type(/^Reason for cancelling/, 'Typed twice')
  await click('Cancel the aid')
  await waitFor(() => expect(cancelled).toEqual({ reason: 'Typed twice' }))
})

const ownAid: Aid = {
  ...given,
  locked: true,
  charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: 'Al Kheir' },
}
const aidRequest: AidRequest = {
  id: 'r9',
  type: 'aid_correct',
  status: 'pending',
  nationalId: '28503123100457',
  fullName: 'سعيد',
  fields: ['aidDate', 'amount'],
  indigentId: 'p1',
  submittedAt: '2026-12-22T10:00:00Z',
  submittedBy: 'منى',
  reviewedAt: null,
  reviewNote: null,
  charity: ownAid.charity,
  reason: 'Typed wrong',
  aid: ownAid,
  before: { aidDate: '2026-12-11', amount: 500 },
  after: { aidDate: '2026-12-01', amount: 450 },
  similar: [],
}

it('asks the administration once 24 hours have passed', async () => {
  const server = stubApi(makeUser('charity_owner'))
  const row = { ...ownAid, indigent: { id: 'p1', fullName: 'سعيد' }, recordedBy: 'منى' }
  let current = { ...row, locked: false }
  const reviewed = { ...row, id: 'x2', request: { id: 'r9', status: 'pending' } }
  server.handlers['/api/aid?page=1'] = () => page([current, reviewed])
  server.handlers['PUT /api/aid/x1'] = () => {
    current = row
    return json(409, { code: 'CONFLICT', message: '', details: { field: 'aidLocked' } })
  }
  const sent: unknown[] = []
  server.handlers['POST /api/indigent-requests/aid'] = (body) => {
    sent.push(body)
    return json(201, { id: 'r1' })
  }
  open('/charity/aid')
  expect(await screen.findByRole('link', { name: 'Your request is under review' })).toHaveAttribute(
    'href',
    '/charity/requests/r9',
  )

  // The time runs out while the dialog is open: it becomes a request, keeping what was typed
  await click('Correct')
  type(/^Amount \(EGP\)/, '450')
  await click('Save changes')
  await click('Send request')
  await screen.findByText('This field is required.')
  expect(sent).toHaveLength(0)
  type(/^Reason for the correction/, 'Typed wrong')
  await click('Send request')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(sent[0]).toMatchObject({
    type: 'aid_correct',
    aidId: 'x1',
    changes: { value: 450, aidDate: '2026-12-11' },
    reason: 'Typed wrong',
  })

  await click('Request cancellation')
  type(/^Reason for cancelling/, 'Typed twice')
  await click('Send request')
  await waitFor(() =>
    expect(sent[1]).toEqual({ type: 'aid_cancel', aidId: 'x1', reason: 'Typed twice' }),
  )
})

it('shows a reviewer the record, both values and similar aid', async () => {
  const server = stubApi(makeUser('super_admin'))
  server.handlers['/api/indigent-requests/r9'] = () => json(200, { ...aidRequest, similar: [given] })
  server.handlers['/api/indigent-requests?status=pending&page=1'] = () =>
    json(200, {
      items: [aidRequest],
      total: 1,
      pageSize: 25,
      counts: { pending: 1, changes_requested: 0, approved: 0, rejected: 0 },
    })
  server.handlers['POST /api/indigent-requests/r9/approve'] = () => json(200, { indigentId: 'p1' })
  open('/admin/inbox')
  await screen.findByText('Date, Amount')
  await click('سعيد', 'link')
  await screen.findByText('Typed wrong')
  screen.getByText('Al Nour') // the similar aid
  const change = screen.getByRole('row', { name: /^Amount EGP 500 EGP 450/ })
  expect(change).toBeInTheDocument()
  await click('Approve')
  await screen.findByText('سعيد: approved, and the aid corrected.')
})

it('lets a charity complete a returned aid request', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers['/api/indigent-requests/r9'] = () =>
    json(200, { ...aidRequest, status: 'changes_requested', reviewNote: 'Which day?' })
  server.handlers['/api/indigent-requests?page=1'] = () => json(200, {
    items: [],
    total: 0,
    pageSize: 25,
    counts: { pending: 0, changes_requested: 0, approved: 0, rejected: 0 },
  })
  let sent: unknown
  server.handlers['PUT /api/indigent-requests/r9/aid'] = (body) => {
    sent = body
    return new Response(null, { status: 204 })
  }
  const app = open('/charity/requests/r9')
  await screen.findByText('Which day?')
  await click('Complete the request')
  type(/^Date/, '2026-12-02')
  await click('Send request')
  await waitFor(() => expect(app.path()).toBe('/charity/requests'))
  expect(sent).toMatchObject({
    type: 'aid_correct',
    changes: { value: 450, aidDate: '2026-12-02' },
    reason: 'Typed wrong',
  })
})

it('offers recording to charities only', async () => {
  const server = stubApi(makeUser('super_admin'))
  open('/admin')
  await screen.findByText('Welcome, Test User')
  expect(screen.queryByRole('link', { name: 'Record aid' })).not.toBeInTheDocument()
  expect(server.user?.permissions).not.toContain('aid.record')
})

it("filters the charity's own aid", async () => {
  const server = stubApi(makeUser('charity_owner'))
  const row = { ...given, indigent: { id: 'p1', fullName: 'سعيد' }, recordedBy: 'منى' }
  server.handlers['/api/aid?page=1'] = () =>
    json(200, { items: [row], total: 1, pageSize: 25, money: 500 })
  server.handlers['/api/aid?visibility=private&page=1'] = () => page([])
  const app = open('/charity/aid')
  await screen.findByText('1 aid record · EGP 500 in money')
  screen.getByText('منى')
  type(/^Visibility/, 'private')
  await waitFor(() => screen.getByText('No aid matches your filters.'))
  await waitFor(() => expect(app.path()).toBe('/charity/aid?visibility=private'))
  // On phones the filters are behind this button, which says how many are set
  const filters = screen.getByRole('button', { name: 'Filters (1)' })
  const box = document.getElementById(filters.getAttribute('aria-controls')!)!
  expect(box).toContainElement(screen.getByLabelText(/^Visibility/))
  expect(box).toHaveClass('max-sm:hidden')
  fireEvent.click(filters)
  expect(filters).toHaveAttribute('aria-expanded', 'true')
  expect(box).not.toHaveClass('max-sm:hidden')
  await click('Clear filters')
  await screen.findByText('منى')
  await waitFor(() => expect(app.path()).toBe('/charity/aid'))
  screen.getByRole('button', { name: 'Filters' })
})
