import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import type { IndigentRow } from '@/indigents/api'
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

it("starts from a person's file, which shows what they received", async () => {
  const id = 'b3c1f0de-5a51-4c7e-9d0a-3f1f0a2b4c5d'
  const server = stubApi(makeUser('charity_owner'))
  server.handlers[`/api/indigents/${id}`] = () =>
    json(200, {
      ...person(id, 'سعيد'),
      phones: ['01012345678'],
      maritalStatus: null,
      dependentsCount: null,
      monthlyIncome: null,
      consentGiven: true,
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
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Aid' }))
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
  await click('Clear filters')
  await screen.findByText('منى')
  await waitFor(() => expect(app.path()).toBe('/charity/aid'))
})
