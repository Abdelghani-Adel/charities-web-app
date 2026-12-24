import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { json, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'

const TOTAL = 1030
const people = Array.from({ length: TOTAL }, (_, i) => ({
  id: `p${i}`,
  nationalId: '28503123100457',
  fullName: `Person ${i}`,
  birthDate: '1985-03-12',
  gender: 'male',
  district: null,
  types: [],
  status: 'active',
  isFlagged: false,
}))
// By text: the menu that is closing hides the rest from roles
const rows = () => screen.getAllByText(/^Person \d+$/).length
const choose = async (name: string) => {
  const button = await screen.findByRole('button', { name: 'Print' })
  await waitFor(() => expect(button).toBeEnabled())
  // Radix opens a menu on pointer down, or with the keyboard
  fireEvent.keyDown(button, { key: 'Enter' })
  fireEvent.click(await screen.findByRole('menuitem', { name }))
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})
afterEach(() => vi.restoreAllMocks())

const serve = (total = TOTAL) => {
  const server = stubApi(makeUser('charity_employee'))
  const asked: object[] = []
  server.handlers['GET /api/indigents'] = (body) => {
    const [page, size] = [Number(body.page), Number(body.size ?? 25)]
    asked.push({ ...body, page, size })
    const items = people.slice(0, total).slice((page - 1) * size, page * size)
    return json(200, { total, pageSize: size, items })
  }
  return asked
}

it('prints the open page or every page, both with the filters', async () => {
  const asked = serve()
  const printed: { rows: number; heading: string }[] = []
  vi.spyOn(window, 'print').mockImplementation(() => {
    const heading = screen.getByText('Beneficiaries', { selector: 'header h2' }).parentElement!
    printed.push({ rows: rows(), heading: heading.textContent })
  })
  const app = open('/charity/indigents?status=active&type=t2&page=2')
  await screen.findByText('Person 25')

  await choose('Current page')
  await waitFor(() => expect(printed).toHaveLength(1))
  expect(printed[0].rows).toBe(25)
  expect(printed[0].heading).toContain('Status: Active · Type: Debtors')
  expect(printed[0].heading).toContain('Page 2 of 42')
  act(() => void window.dispatchEvent(new Event('afterprint')))

  await choose('All pages (42)')
  await waitFor(() => expect(printed).toHaveLength(2))
  expect(printed[1].rows).toBe(TOTAL)
  expect(printed[1].heading).toContain('Status: Active · Type: Debtors')
  expect(printed[1].heading).not.toContain('Page 2')
  expect(asked.slice(-2)).toEqual([
    expect.objectContaining({ status: 'active', typeId: 't2', page: 1, size: 1000 }),
    expect.objectContaining({ status: 'active', typeId: 't2', page: 2, size: 1000 }),
  ])

  act(() => void window.dispatchEvent(new Event('afterprint')))
  await waitFor(() => expect(rows()).toBe(25))
  expect(app.path()).toContain('page=2')
}, 30_000)

it('prints at once when there is only one page', async () => {
  serve(3)
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  open('/charity/indigents')
  await screen.findByText('Person 0')
  fireEvent.click(screen.getByRole('button', { name: 'Print' }))
  await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
})

it('changes how many rows a page has, from its first page', async () => {
  const asked = serve(60)
  const app = open('/charity/indigents?type=t2&page=3')
  await screen.findByText('Person 50')
  const size = () => screen.getByLabelText('Rows per page')
  expect(size()).toHaveDisplayValue('25')
  fireEvent.change(size(), { target: { value: '50' } })
  await waitFor(() => expect(rows()).toBe(50))
  expect(asked.at(-1)).toMatchObject({ typeId: 't2', page: 1, size: 50 })
  await waitFor(() => expect(app.path()).toBe('/charity/indigents?type=t2&size=50'))
  fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
  await waitFor(() => expect(rows()).toBe(10))
  // Everything fits now, but the way back stays
  fireEvent.change(size(), { target: { value: '1000' } })
  await waitFor(() => expect(rows()).toBe(60))
  fireEvent.change(size(), { target: { value: '25' } })
  await waitFor(() => expect(app.path()).toBe('/charity/indigents?type=t2'))
})
