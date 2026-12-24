import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { json, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'

const ID = 'b3c1f0de-5a51-4c7e-9d0a-3f1f0a2b4c5d'
const person = {
  id: ID,
  fullName: 'سعيد',
  nationalId: '28503123100457',
  birthDate: '1985-03-12',
  gender: 'male',
  district: null,
  types: [],
  status: 'active',
  isFlagged: true,
  phones: ['01012345678'],
  maritalStatus: null,
  dependentsCount: 3,
  consentGiven: true,
  createdAt: '2026-12-20T10:00:00Z',
  createdByCharity: null,
  openEdits: [],
}
const aid = (id: string, over: object) => ({
  id,
  aidDate: '2026-12-10',
  amount: null,
  quantity: null,
  description: null,
  notes: null,
  visibility: 'public',
  duplicateOverrideReason: null,
  status: 'active',
  cancelReason: null,
  category: { id: 'k1', nameAr: 'مال', nameEn: 'Money' },
  charity: { id: 'c2', nameAr: 'مؤسسة النور', nameEn: 'Al Nour' },
  locked: true,
  request: null,
  ...over,
})
const report = {
  id: 'b1',
  type: 'selling_aid',
  description: 'Sold the food box',
  incidentDate: null,
  status: 'confirmed',
  createdAt: '2026-12-20T10:00:00Z',
  reviewedAt: '2026-12-21T10:00:00Z',
  indigent: person,
  charity: { id: 'c2', nameAr: 'مؤسسة النور', nameEn: 'Al Nour' },
  submittedBy: null,
  reviewNote: null,
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it("opens from the person's file, adds up the aid and prints", async () => {
  const server = stubApi(makeUser('charity_employee'))
  server.handlers[`/api/indigents/${ID}`] = () => json(200, person)
  server.handlers[`/api/indigents/${ID}/report?`] = () =>
    json(200, {
      aid: [
        aid('a1', { amount: 500 }),
        aid('a2', {
          amount: 1000,
          visibility: 'private',
          charity: { id: 'c1', nameAr: 'جمعية الخير', nameEn: 'Al Kheir' },
        }),
      ],
      reports: [report],
      cases: [
        {
          id: 'f1',
          title: 'Heart surgery',
          caseType: 'medical',
          status: 'open',
          targetAmount: 45000,
          raised: 28000,
          deadline: null,
          createdAt: '2026-12-01T10:00:00Z',
          charity: report.charity,
          indigent: person,
        },
      ],
    })
  server.handlers[`/api/indigents/${ID}/report?from=2026-12-15`] = () =>
    json(200, { aid: [], reports: [], cases: [] })
  const print = vi.fn()
  vi.stubGlobal('print', print)
  const app = open(`/charity/indigents/${ID}`)

  fireEvent.keyDown(await screen.findByRole('button', { name: 'More' }), { key: 'Enter' })
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Report' }))
  await screen.findByText('EGP 1,500')
  expect(app.path()).toBe(`/charity/indigents/${ID}/report`)
  expect(document.title).toBe('Report on سعيد')
  screen.getByText('Sold the food box')
  expect(screen.getByText('Heart surgery').closest('tr')).toHaveTextContent('45,00028,000')
  screen.getByText(/private aid that other charities cannot see/)
  screen.getByText(/Made by Test User \(Al Kheir\)/)
  fireEvent.click(screen.getByRole('button', { name: 'Print / save as PDF' }))
  expect(print).toHaveBeenCalledOnce()

  fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-15' } })
  await screen.findByText('No aid matches your filters.')
  await waitFor(() =>
    expect(app.path()).toBe(`/charity/indigents/${ID}/report?from=2026-12-15`),
  )
  screen.getByText(/Period:.*From 15 Dec 2026/)
})

it('lets only a moderator take the flag off, with a reason', async () => {
  const server = stubApi(makeUser('super_admin'))
  let flagged = true
  server.handlers[`/api/indigents/${ID}`] = () => json(200, { ...person, isFlagged: flagged })
  const sent: unknown[] = []
  server.handlers[`POST /api/indigents/${ID}/clear-flag`] = (body) => {
    sent.push(body)
    flagged = false
    return new Response(null, { status: 204 })
  }
  open(`/admin/indigents/${ID}`)
  const press = async () => {
    const buttons = await screen.findAllByRole('button', { name: 'Remove the flag' })
    fireEvent.click(buttons[buttons.length - 1])
  }
  await press()
  await press()
  await screen.findByText('This field is required.')
  expect(sent).toHaveLength(0)
  fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: 'A year without trouble' } })
  await press()
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Remove the flag' })).not.toBeInTheDocument(),
  )
  expect(sent).toEqual([{ reason: 'A year without trouble' }])
})
