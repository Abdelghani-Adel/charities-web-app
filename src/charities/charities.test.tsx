import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { Charity, CharityRow, CharityUser } from './api'

const row = (overrides: Partial<CharityRow>): CharityRow => ({
  id: 'c1',
  nameAr: 'جمعية الأمل',
  nameEn: null,
  licenseNumber: '2210/2012',
  status: 'active',
  district: null,
  ownerName: 'سامية فؤاد',
  userCount: 1,
  ...overrides,
})

const charity: Charity = {
  id: 'c1',
  nameAr: 'جمعية الأمل',
  nameEn: null,
  licenseNumber: '2210/2012',
  phone: '065 344 1122',
  email: null,
  district: null,
  address: null,
  status: 'active',
  createdAt: '2026-12-11T10:00:00Z',
}
const owner: CharityUser = {
  id: 'u9',
  fullName: 'سامية فؤاد',
  username: 'alamal.owner',
  phone: null,
  role: 'charity_owner',
  isActive: true,
  mustChangePassword: false,
  lastLoginAt: null,
  permissions: [],
}
const USERS = '/api/charities/c1/users?page=1'

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('keeps the search and page of the list in the address', async () => {
  const server = stubApi(makeUser('super_admin'))
  const second = row({ id: 'c2', nameAr: 'مؤسسة النور' })
  server.handlers['/api/charities?page=1'] = () => listOf([row({})], 26)
  server.handlers['/api/charities?page=2'] = () => listOf([second], 26)
  server.handlers['/api/charities?q=0981&page=1'] = () => listOf([second])
  const app = open('/admin/charities?page=2')
  await screen.findByText('مؤسسة النور')
  screen.getByText('Page 2 of 2')
  fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
  await screen.findByText('جمعية الأمل')
  await waitFor(() => expect(app.path()).toBe('/admin/charities'))

  fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
  await waitFor(() => expect(app.path()).toBe('/admin/charities?page=2'))
  type(/Search by charity/, '0981')
  await waitFor(() => expect(app.path()).toBe('/admin/charities?q=0981'))
  await waitFor(() => expect(screen.queryByText(/^Page/)).not.toBeInTheDocument())
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  await screen.findByText('جمعية الأمل')
  expect(screen.getByLabelText(/Search by charity/)).toHaveValue('')
  await waitFor(() => expect(app.path()).toBe('/admin/charities'))
})

it('checks the form, shows a taken username, then registers', async () => {
  const server = stubApi(makeUser('super_admin'))
  const sent: unknown[] = []
  server.handlers['POST /api/charities'] = (body) => {
    sent.push(body)
    return sent.length === 1
      ? json(409, { code: 'CONFLICT', message: '', details: { field: 'username' } })
      : json(201, { id: 'c1' })
  }
  server.handlers['/api/charities/c1'] = () => json(200, charity)
  server.handlers[USERS] = () => listOf([owner])
  const app = open('/admin/charities/new')
  const submit = async () =>
    fireEvent.click(await screen.findByRole('button', { name: /Register charity and/ }))

  await submit()
  // Charity name, license, phone, area; owner name and phone
  expect(await screen.findAllByText('This field is required.')).toHaveLength(6)
  expect(sent).toHaveLength(0)

  type(/Charity name \(Arabic\)/, 'جمعية الأمل')
  type(/License number/, '2210/2012')
  type(/^Phone/, '٠٦٥ ٣٤٤ ١١٢٢')
  type(/^Area/, 'd1')
  type(/Full name/, 'سامية فؤاد')
  type(/Owner phone/, '010 9999 4444')
  type(/Username/, 'alamal.owner')
  type(/Initial password/, 'initial-pass-1')
  await submit()
  await screen.findByText('This username is already in use.')
  await submit()
  await waitFor(() => expect(app.path()).toBe('/admin/charities/c1'))
})

it('asks before suspending', async () => {
  const server = stubApi(makeUser('super_admin'))
  let status: Charity['status'] = 'active'
  server.handlers['/api/charities/c1'] = () => json(200, { ...charity, status })
  server.handlers[USERS] = () => listOf([owner])
  server.handlers['/api/charities/c1/suspend'] = () => {
    status = 'suspended'
    return new Response(null, { status: 204 })
  }
  open('/admin/charities/c1')
  fireEvent.click(await screen.findByRole('button', { name: 'Suspend charity' }))
  const dialog = await screen.findByRole('dialog')
  expect(status).toBe('active')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Suspend charity' }))
  await screen.findByRole('button', { name: 'Reactivate charity' })
})

it('hides the password button from an admin who may not reset passwords', async () => {
  const admin = makeUser('admin', { permissions: ['charities.manage'] })
  const server = stubApi(admin)
  server.handlers['/api/charities/c1'] = () => json(200, charity)
  server.handlers[USERS] = () => listOf([owner])
  open('/admin/charities/c1')
  await screen.findByRole('button', { name: 'Deactivate' })
  expect(screen.queryByRole('button', { name: 'Password' })).not.toBeInTheDocument()
})
