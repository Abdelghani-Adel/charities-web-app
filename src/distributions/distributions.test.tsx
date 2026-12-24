import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import type { Aid } from '@/aid/api'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { Distribution, Listed } from './api'

const ID = 'b3c1f0de-5a51-4c7e-9d0a-3f1f0a2b4c5d'
const distribution = (extra: Partial<Distribution> = {}): Distribution => ({
  id: ID,
  name: 'Ramadan boxes',
  date: '2026-12-20',
  place: 'Main hall',
  categoryId: 'a1',
  category: { id: 'a1', nameAr: 'مال', nameEn: 'Money', unitType: 'money' },
  value: 100,
  stock: 1000,
  description: null,
  visibility: 'public',
  status: 'open',
  createdBy: 'منى',
  started: true,
  listed: 2,
  received: 0,
  given: 0,
  days: [],
  recent: 1,
  undecided: 1,
  ...extra,
})
const given: Aid = {
  id: 'x1',
  aidDate: '2026-12-11',
  amount: 100,
  quantity: null,
  description: null,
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
const listed = (id: string, fullName: string, extra: Partial<Listed> = {}): Listed => ({
  indigent: {
    id,
    fullName,
    nationalId: '28503123100457',
    status: 'active',
    isFlagged: false,
    district: null,
  },
  reason: null,
  received: null,
  recent: [],
  ...extra,
})
const noContent = () => new Response(null, { status: 204 })
const path = `/api/distributions/${ID}`
const click = async (name: string | RegExp, role = 'button') =>
  fireEvent.click(await screen.findByRole(role, { name }))

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('marks people with one tap, asking for a reason only after a warning', async () => {
  const server = stubApi(makeUser('charity_employee'))
  const people = [listed('p1', 'سعيد'), listed('p2', 'هدى', { recent: [given] })]
  const receive = (at: number) => {
    const aid = { ...given, id: `n${at}`, charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: null } }
    people[at] = { ...people[at], recent: [], received: { at: '2026-12-20T10:00:00Z', by: 'منى', aid } }
    return json(201, { aidId: aid.id })
  }
  server.handlers[path] = () =>
    json(200, distribution({ received: people.filter((one) => one.received).length }))
  server.handlers[`GET ${path}/people`] = () => listOf(people)
  server.handlers[`POST ${path}/people/p1/receive`] = () => receive(0)
  const reasons: unknown[] = []
  server.handlers[`POST ${path}/people/p2/receive`] = (body) => {
    reasons.push(body.reason)
    if (body.reason) return receive(1)
    const warnings = [{ indigentId: 'p2', aid: [given] }]
    return json(409, { code: 'DUPLICATE_AID', message: '', details: { days: 30, warnings } })
  }
  open(`/charity/distributions/${ID}`)

  expect(await screen.findByRole('progressbar', { name: '0 of 2 received' })).toHaveAttribute('aria-valuenow', '0')
  await click('Mark سعيد as received')
  await screen.findByText(/marked by منى/)
  await screen.findByRole('progressbar', { name: '1 of 2 received' })
  expect(screen.queryByRole('button', { name: 'Mark سعيد as received' })).not.toBeInTheDocument()
  // A mistake is undone by cancelling the aid
  screen.getByRole('button', { name: 'Undo receipt' })
  // Preparing is for the owner
  expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()

  await click('Mark هدى as received')
  const dialog = within(await screen.findByRole('dialog'))
  dialog.getByText('Al Nour')
  fireEvent.click(dialog.getByRole('button', { name: 'Mark as received' }))
  await dialog.findByText('This field is required.')
  fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'Large family' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Mark as received' }))
  await waitFor(() => expect(screen.getAllByText(/marked by منى/)).toHaveLength(2))
  expect(reasons).toEqual([undefined, 'Large family'])
})

it('says that undoing a receipt puts the person back on the list', async () => {
  const server = stubApi(makeUser('charity_employee'))
  const own = { ...given, id: 'n1', charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: null } }
  let received: Listed['received'] = { at: '2026-12-20T10:00:00Z', by: 'منى', aid: own }
  server.handlers[path] = () => json(200, distribution())
  server.handlers[`GET ${path}/people`] = () => listOf([listed('p1', 'سعيد', { received })])
  let sent: unknown
  server.handlers['POST /api/aid/n1/cancel'] = (body) => {
    sent = body
    received = null
    return noContent()
  }
  open(`/charity/distributions/${ID}`)
  await click('Undo receipt')
  const dialog = within(await screen.findByRole('dialog'))
  dialog.getByText(/the person goes back to those who have not received/)
  fireEvent.click(dialog.getByRole('button', { name: 'Undo receipt' }))
  await screen.findByRole('button', { name: 'Mark سعيد as received' })
  expect(sent).toEqual({ reason: 'Marked as received by mistake' })
})

it('shows that a colleague was faster', async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers[path] = () => json(200, distribution())
  let loads = 0
  server.handlers[`GET ${path}/people`] = () => {
    loads++
    return listOf([listed('p1', 'سعيد')])
  }
  server.handlers[`POST ${path}/people/p1/receive`] = () =>
    json(409, { code: 'CONFLICT', message: '', details: { field: 'distributionReceived' } })
  open(`/charity/distributions/${ID}`)
  await click('Mark سعيد as received')
  await screen.findByText('This person was already marked as received.')
  await waitFor(() => expect(loads).toBe(2))
})

it('saves once when the button is pressed twice at once', async () => {
  const server = stubApi(makeUser('charity_owner'))
  let created = 0
  server.handlers['POST /api/distributions'] = () => {
    created++
    return json(201, { id: ID })
  }
  server.handlers[path] = () => json(200, distribution({ listed: 0 }))
  server.handlers['GET /api/indigents'] = () => listOf([])
  open('/charity/distributions/new')
  const type = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  const save = await screen.findByRole('button', { name: 'Save and choose people' })
  type(/^Name of the distribution/, 'Ramadan boxes')
  type(/^Category/, 'a1')
  type(/^Amount for each person/, '100')
  // In one go, before anything is drawn again
  act(() => {
    save.click()
    save.click()
  })
  await screen.findByText('Add people to Ramadan boxes')
  expect(created).toBe(1)
})

it('lets the owner decide about flagged people before the day', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers[path] = () => json(200, distribution({ started: false, date: '2027-02-01' }))
  const states: unknown[] = []
  server.handlers[`GET ${path}/people`] = (body) => {
    states.push(body.state)
    return listOf([listed('p2', 'هدى', { recent: [given] })])
  }
  let sent: unknown
  server.handlers[`POST ${path}/people/reason`] = (body) => {
    sent = body
    return noContent()
  }
  const app = open(`/charity/distributions/${ID}`)
  await screen.findByText('People can be marked from 1 Feb 2027.')
  await click('Show them', 'link')
  await waitFor(() => expect(states).toContain('recent'))
  expect(app.path()).toBe(`/charity/distributions/${ID}?state=recent`)
  screen.getByText('Al Nour')
  expect(screen.queryByRole('button', { name: /as received$/ })).not.toBeInTheDocument()

  await click('Choose هدى', 'checkbox')
  await click('Write a reason')
  fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'Large family' } })
  await click('Save the reason')
  await waitFor(() => expect(sent).toEqual({ indigentIds: ['p2'], reason: 'Large family' }))
})

it('asks before leaving people who are ticked but not added', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers[path] = () => json(200, distribution())
  server.handlers[`GET ${path}/people`] = () => listOf([])
  server.handlers['GET /api/indigents'] = () =>
    listOf([{ ...listed('p1', 'سعيد').indigent, birthDate: '1985-03-12', gender: 'male', types: [] }])
  const app = open(`/charity/distributions/${ID}/people`)
  await click('سعيد', 'checkbox')
  await click('Back to the distribution', 'link')
  await screen.findByText(/^You chose 1 but did not add them/)
  await click('Stay')
  expect(await screen.findByRole('checkbox', { name: 'سعيد' })).toBeChecked()
  expect(app.path()).toBe(`/charity/distributions/${ID}/people`)
  await click('Back to the distribution', 'link')
  await click('Leave without adding')
  await waitFor(() => expect(app.path()).toBe(`/charity/distributions/${ID}`))
})

it('leaves at once when nobody is ticked', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers[path] = () => json(200, distribution())
  server.handlers[`GET ${path}/people`] = () => listOf([])
  server.handlers['GET /api/indigents'] = () =>
    listOf([{ ...listed('p1', 'سعيد').indigent, birthDate: '1985-03-12', gender: 'male', types: [] }])
  const app = open(`/charity/distributions/${ID}/people`)
  await click('سعيد', 'checkbox')
  await click('سعيد', 'checkbox')
  await click('Back to the distribution', 'link')
  await waitFor(() => expect(app.path()).toBe(`/charity/distributions/${ID}`))
})

it('creates a distribution, then fills its list by filter', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers['/api/distributions?page=1'] = () =>
    json(200, {
      items: [],
      total: 0,
      pageSize: 25,
      counts: { open: 0, closed: 0, cancelled: 0 },
    })
  let created: unknown
  server.handlers['POST /api/distributions'] = (body) => {
    created = body
    return json(201, { id: ID })
  }
  server.handlers[path] = () => json(200, distribution({ listed: 0, recent: 0, undecided: 0 }))
  server.handlers['GET /api/indigents'] = () =>
    listOf([{ ...listed('p1', 'سعيد').indigent, birthDate: '1985-03-12', gender: 'male', types: [] }])
  let added: unknown
  server.handlers[`POST ${path}/people/matching`] = (body) => {
    added = body
    return json(200, { added: 40, already: 2 })
  }
  open('/charity/distributions')
  await click('New distribution', 'link')
  await click('Save and choose people')
  expect(await screen.findAllByText('This field is required.')).toHaveLength(3)
  const type = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  type(/^Name of the distribution/, 'Ramadan boxes')
  type(/^Category/, 'a1')
  type(/^Amount for each person/, '١٠٠')
  await click('Save and choose people')
  await screen.findByText('Add people to Ramadan boxes')
  expect(created).toMatchObject({ name: 'Ramadan boxes', value: 100, stock: null })

  await screen.findByText('سعيد')
  type(/^Area/, 'd1')
  await click('Add everyone who matches')
  fireEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', {
      name: 'Add everyone who matches',
    }),
  )
  await screen.findByText('Added to the list: 40. Already on it: 2.')
  expect(added).toEqual({ q: '', districtId: 'd1' })
})

it('marks who is on the distribution already, and leaves them out of the choice', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers[path] = () => json(200, distribution())
  let asked: unknown
  const onIt = new Set(['p1'])
  server.handlers['GET /api/indigents'] = (body) => {
    asked = body
    return listOf(
      ['p1', 'p2'].map((id) => ({
        ...listed(id, id === 'p1' ? 'سعيد' : 'هدى').indigent,
        birthDate: '1985-03-12',
        gender: 'male',
        types: [],
        listed: onIt.has(id),
      })),
    )
  }
  let added: unknown
  server.handlers[`POST ${path}/people`] = (body) => {
    added = body
    onIt.add('p2')
    return json(200, { added: 1, already: 0 })
  }
  open(`/charity/distributions/${ID}/people`)
  expect(await screen.findByRole('checkbox', { name: 'سعيد' })).toBeDisabled()
  expect(asked).toMatchObject({ distributionId: ID })
  expect(screen.getAllByText('On the list')).toHaveLength(1)
  await click('Select everyone on this page', 'checkbox')
  await click('Add those chosen (1)')
  await waitFor(() => expect(added).toEqual({ indigentIds: ['p2'] }))
  await waitFor(() => expect(screen.getAllByText('On the list')).toHaveLength(2))
})

it('enters a paper list with the day people came', async () => {
  const server = stubApi(makeUser('charity_employee'))
  const days = [
    { date: '2026-12-20', received: 3 },
    { date: '2026-12-21', received: 4 },
  ]
  server.handlers[path] = () => json(200, distribution({ date: '2020-01-01', days }))
  const aid = { ...given, aidDate: '2020-01-02' }
  server.handlers[`GET ${path}/people`] = () =>
    listOf([
      listed('p1', 'سعيد'),
      listed('p2', 'هدى', { received: { at: '2026-12-20T10:00:00Z', by: 'منى', aid } }),
    ])
  const sent: unknown[] = []
  server.handlers[`POST ${path}/people/p1/receive`] = (body) => {
    sent.push(body.day)
    return json(201, { aidId: 'n1' })
  }
  open(`/charity/distributions/${ID}`)
  await screen.findByText('Received 2 Jan 2020 · marked by منى')
  screen.getByText('Received on each day:')
  await click('Mark سعيد as received')
  await waitFor(() => expect(sent).toEqual([undefined]))

  const day = screen.getByLabelText(/^Day they received/)
  fireEvent.change(day, { target: { value: '2019-12-31' } })
  await screen.findByText(/Choose a day from the first day/)
  const mark = () => screen.getByRole('button', { name: 'Mark سعيد as received' })
  expect(mark()).toBeDisabled()
  fireEvent.change(day, { target: { value: '2020-01-03' } })
  await waitFor(() => expect(mark()).toBeEnabled())
  await click('Mark سعيد as received')
  await waitFor(() => expect(sent).toEqual([undefined, '2020-01-03']))
})

it('asks before taking people off the list', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers[path] = () => json(200, distribution({ started: false }))
  server.handlers[`GET ${path}/people`] = () => listOf([listed('p1', 'سعيد')])
  const removed: unknown[] = []
  server.handlers[`POST ${path}/people/remove`] = (body) => {
    removed.push(body)
    return noContent()
  }
  open(`/charity/distributions/${ID}`)
  await click('Choose سعيد', 'checkbox')
  await click('Remove from the list')
  const dialog = within(await screen.findByRole('dialog'))
  dialog.getByText(/^People to remove: 1\./)
  expect(removed).toHaveLength(0)
  fireEvent.click(dialog.getByRole('button', { name: 'Remove from the list' }))
  await screen.findByText('Removed from the list.')
  expect(removed).toEqual([{ indigentIds: ['p1'] }])
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('offers the add request for someone nobody has registered', async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers[path] = () => json(200, distribution())
  server.handlers[`GET ${path}/people`] = (body) =>
    listOf(body.q ? [] : [listed('p1', 'سعيد')])
  server.handlers['POST /api/indigents/lookup'] = () => json(200, { result: 'none' })
  open(`/charity/distributions/${ID}`)
  fireEvent.change(await screen.findByRole('searchbox'), { target: { value: '28503123100457' } })
  await screen.findByRole('link', { name: /Add/ })
  screen.getByText(/Once the administration approves/)
})

it('warns about the stock only while someone is waiting', async () => {
  const server = stubApi(makeUser('charity_owner'))
  let received = 2
  server.handlers[path] = () => json(200, distribution({ received, stock: 100, given: received * 100 }))
  server.handlers[`GET ${path}/people`] = () => listOf([])
  const app = open(`/charity/distributions/${ID}`)
  await screen.findByText('Stock left', { exact: false }).catch(() => undefined)
  await screen.findByRole('tab', { name: /./, selected: true })
  expect(screen.queryByText(/What is left is not enough/)).not.toBeInTheDocument()
  received = 1
  await app.queryClient.invalidateQueries()
  await screen.findByText(/What is left is not enough/)
})

it('says how much more was given than there was, instead of a number below zero', async () => {
  const server = stubApi(makeUser('charity_employee'))
  let given = 1000
  server.handlers[path] = () => json(200, distribution({ received: 1, given }))
  server.handlers[`GET ${path}/people`] = () => listOf([])
  const app = open(`/charity/distributions/${ID}`)
  const figure = (label: string) => screen.getByText(label).nextElementSibling
  await screen.findByText('Left')
  expect(figure('Left')).toHaveTextContent(/^EGP 0$/)
  given = 1200
  await app.queryClient.invalidateQueries()
  await screen.findByText('More than there was')
  expect(figure('More than there was')).toHaveTextContent(/^EGP 200$/)
  expect(screen.queryByText('Left')).not.toBeInTheDocument()
})

it('prints everyone with a place to sign', async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers[path] = () => json(200, distribution())
  server.handlers[`${path}/sheet?`] = () =>
    json(200, {
      distribution: distribution(),
      people: [listed('p1', 'سعيد'), listed('p2', 'هدى', { recent: [given] })],
    })
  open(`/charity/distributions/${ID}/print`)
  const table = within(await screen.findByRole('table'))
  expect(table.getAllByRole('row')).toHaveLength(3)
  table.getByText('Signature')
  table.getByText('Recently received the same, needs a reason')
})

it('opens on preparing while nobody is on the list', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers[path] = () => json(200, distribution({ listed: 0, recent: 0, undecided: 0 }))
  server.handlers[`GET ${path}/people`] = () => listOf([])
  open(`/charity/distributions/${ID}`)
  expect(await screen.findByRole('tab', { selected: true })).toHaveTextContent('Prepare the list')
  await screen.findByRole('link', { name: 'Add people' })
})
