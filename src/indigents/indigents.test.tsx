import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import ar from '@/i18n/locales/ar.json'
import en from '@/i18n/locales/en.json'
import { json, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { AddRequest, ImportResult } from './api'

const ID = '29811053100822'
const noContent = () => new Response(null, { status: 204 })
const requestPage = (items: unknown[] = []) =>
  json(200, {
    items,
    total: items.length,
    pageSize: 25,
    counts: { pending: items.length, changes_requested: 0, approved: 0, rejected: 0 },
  })

const request: AddRequest = {
  id: 'r1',
  status: 'pending',
  nationalId: ID,
  fullName: 'نادية فتحي',
  indigentId: null,
  submittedAt: '2026-12-20T10:00:00Z',
  submittedBy: 'منى سعيد',
  reviewedAt: null,
  reviewNote: null,
  charity: { nameAr: 'جمعية الخير', nameEn: null },
  data: {
    nationalId: ID,
    fullName: 'نادية فتحي',
    birthDate: '1998-11-05',
    gender: 'female',
    phones: ['01077773333'],
    districtId: 'd3',
    typeIds: ['t1'],
    district: { id: 'd3', nameAr: 'منطقة قديمة', nameEn: 'Old area' },
    types: [{ id: 't1', nameAr: 'أرامل', nameEn: 'Widows' }],
    maritalStatus: 'widowed',
    dependentsCount: 3,
    monthlyIncome: 1200,
    consentGiven: true,
  },
  similar: [{ id: 'p1', fullName: 'فتحي عبد الرحمن', nationalId: ID, reason: 'phone' }],
}

const person = {
  id: 'p1',
  nationalId: '28503123100457',
  fullName: 'سعيد إبراهيم',
  birthDate: '1985-03-12',
  gender: 'male',
  district: null,
  types: [],
  status: 'active',
  isFlagged: false,
}

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = async (name: string | RegExp, role = 'button') =>
  fireEvent.click(await screen.findByRole(role, { name }))

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('goes from an unknown National ID to a request for review', async () => {
  const server = stubApi(makeUser('charity_employee'))
  const sent: unknown[] = []
  server.handlers['POST /api/indigents/lookup'] = (body) => {
    expect(body).toEqual({ nationalId: ID })
    return json(200, { result: 'none' })
  }
  server.handlers['POST /api/indigent-requests'] = (body) => {
    sent.push(body)
    return sent.length === 1
      ? json(409, { code: 'CONFLICT', message: '', details: { field: 'nationalId.pending' } })
      : json(201, { id: 'r1' })
  }
  server.handlers['/api/indigent-requests?page=1'] = () => requestPage([request])
  const searches: unknown[] = []
  server.handlers['POST /api/indigents/search'] = (body) => {
    searches.push(body)
    return json(200, { items: body.q ? [] : [person], total: body.q ? 0 : 1, pageSize: 25 })
  }
  const app = open('/charity/indigents')

  expect(await screen.findByRole('link', { name: 'سعيد إبراهيم' })).toHaveAttribute(
    'href',
    '/charity/indigents/p1',
  )
  fireEvent.change(screen.getByLabelText('Type'), { target: { value: 't2' } })
  await waitFor(() => expect(searches.at(-1)).toMatchObject({ q: '', typeId: 't2' }))
  await waitFor(() => expect(app.path()).toBe('/charity/indigents?type=t2'))
  type(/^Search by name/, 'nobody')
  await screen.findByText('No beneficiary matches your search.')
  // A name or National ID stays out of the address
  expect(app.path()).toBe('/charity/indigents?type=t2')
  await click('Clear filters')
  await screen.findByRole('link', { name: 'سعيد إبراهيم' })
  expect(screen.getByLabelText(/^Search by name/)).toHaveValue('')
  await waitFor(() => expect(app.path()).toBe('/charity/indigents'))
  type(/^Search by name/, '٢٩٨١١٠٥٣١٠٠٨٢٢')
  await click('Add a new beneficiary', 'link')

  expect(await screen.findByLabelText('Birth date')).toHaveValue('5 Nov 1998')
  expect(screen.getByLabelText(/^National ID/)).toHaveValue(ID)
  expect(app.path()).not.toContain(ID)
  expect(screen.getByLabelText('Gender')).toHaveValue('Female')
  await click('Send for review')
  // Name, phone and area; the type; and the consent
  expect(await screen.findAllByText('This field is required.')).toHaveLength(3)
  screen.getByText('Choose at least one type.')
  screen.getByText('The person must agree before you can add them.')
  expect(sent).toHaveLength(0)

  type(/Full name/, 'نادية فتحي عبد الرحمن')
  type(/^Phone/, '010 7777 3333')
  expect(screen.queryByRole('option', { name: 'Old area' })).not.toBeInTheDocument()
  type(/^Area/, 'd1')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Widows' }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Debtors' }))
  type(/Monthly income/, '١٬٢٠٠')
  fireEvent.click(screen.getByRole('checkbox', { name: /agree/i }))
  await click('Send for review')
  await screen.findByText('A request for this National ID is already under review.')
  await click('Send for review')
  await waitFor(() => expect(app.path()).toBe('/charity/requests'))
  expect(sent[1]).toMatchObject({
    nationalId: ID,
    phones: ['010 7777 3333'],
    districtId: 'd1',
    typeIds: ['t1', 't2'],
    maritalStatus: null,
    dependentsCount: null,
    monthlyIncome: 1200,
    consentGiven: true,
  })
})

it('lets a charity complete a returned request', async () => {
  const server = stubApi(makeUser('charity_owner'))
  let sent: Record<string, unknown> = {}
  server.handlers['/api/indigent-requests/r1'] = () =>
    json(200, { ...request, status: 'changes_requested', reviewNote: 'Name is short', similar: [] })
  server.handlers['PUT /api/indigent-requests/r1'] = (body) => {
    sent = body
    return noContent()
  }
  server.handlers['/api/indigent-requests?page=1'] = () => requestPage()
  const app = open('/charity/requests/r1')
  await screen.findByText('Name is short')
  // Switched off since, but still this request's area
  expect(screen.getByLabelText(/^Area/)).toHaveDisplayValue('Old area')
  type(/Full name/, 'نادية فتحي عبد الرحمن')
  await click('Send again')
  await waitFor(() => expect(app.path()).toBe('/charity/requests'))
  expect(sent).toMatchObject({ fullName: 'نادية فتحي عبد الرحمن', dependentsCount: 3 })
})

it('shows possible matches and needs a note to reject', async () => {
  const server = stubApi(makeUser('super_admin'))
  const sent: unknown[] = []
  server.handlers['/api/indigent-requests/r1'] = () => json(200, request)
  server.handlers['POST /api/indigent-requests/r1/reject'] = (body) => {
    sent.push(body)
    return noContent()
  }
  server.handlers['/api/indigent-requests?page=1&status=pending'] = () => requestPage()
  const app = open('/admin/inbox/r1')
  await screen.findByRole('link', { name: 'فتحي عبد الرحمن' })
  await click('Reject')
  await screen.findByText('Write the reason so the charity knows what to do.')
  expect(sent).toHaveLength(0)
  type(/Note to the charity/, 'Already registered')
  await click('Reject')
  await waitFor(() => expect(app.path()).toBe('/admin/inbox'))
  expect(sent).toEqual([{ note: 'Already registered' }])
})

it('checks a file before importing it', async () => {
  const server = stubApi(makeUser('super_admin'))
  const result: ImportResult = {
    accepted: 184,
    skipped: [
      { row: 7, nationalId: ID, fullName: 'سعيد', reason: 'registered', problems: [] },
      { row: 9, nationalId: '12', fullName: 'علي', reason: 'invalid', problems: ['nationalId', 'phones'] },
    ],
    unknown: { districts: ['المريخ'], types: [] },
  }
  const imported: Record<string, unknown>[] = []
  server.handlers['/api/charities/options'] = () => json(200, [])
  server.handlers['POST /api/indigents/import/check'] = () => json(200, result)
  server.handlers['POST /api/indigents/import'] = (body) => {
    imported.push(body)
    return json(200, result)
  }
  open('/admin/indigents/import')
  expect(await screen.findByRole('link', { name: 'Excel template' })).toHaveAttribute(
    'href',
    '/api/indigents/import/template/xlsx',
  )
  fireEvent.change(screen.getByLabelText(/^File/), {
    target: { files: [new File(['x'], 'list.xlsx')] },
  })
  const add = await screen.findByRole('button', { name: 'Add 184 people' })
  expect(add).toBeDisabled()
  screen.getByText('Areas: المريخ')
  const [, firstRow] = within(screen.getByRole('table')).getAllByRole('row')
  expect(firstRow).toHaveTextContent('The National ID is not valid. The phone number is not valid.')
  expect(imported).toHaveLength(0)

  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(add)
  await screen.findByText('184 people were added to the shared list.')
  expect(imported[0]).toMatchObject({ consentGiven: 'true', charityId: '' })
})

it('keeps the import to the super admin', async () => {
  const admin = makeUser('admin', { permissions: ['indigents.search', 'indigents.review'] })
  stubApi(admin).handlers['/api/indigents/search'] = () =>
    json(200, { items: [], total: 0, pageSize: 25 })
  open('/admin/indigents')
  await screen.findByRole('link', { name: 'Add directly' })
  expect(screen.queryByRole('link', { name: 'Import from Excel' })).not.toBeInTheDocument()
})

it('has every text in both languages', () => {
  // Plural forms differ by language, so compare without their suffix
  const keys = (node: object, path = ''): string[] =>
    Object.entries(node).flatMap(([key, value]) =>
      typeof value === 'object' && !Array.isArray(value)
        ? keys(value, `${path}${key}.`)
        : [(path + key).replace(/_(zero|one|two|few|many|other)$/, '')],
    )
  expect(new Set(keys(ar))).toEqual(new Set(keys(en)))
})
