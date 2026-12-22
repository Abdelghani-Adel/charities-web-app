import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { json, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'
import type { Charity, CharityRow } from './api'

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
  users: [
    {
      id: 'u9',
      fullName: 'سامية فؤاد',
      username: 'alamal.owner',
      phone: null,
      role: 'charity_owner',
      isActive: true,
      mustChangePassword: false,
      lastLoginAt: null,
    },
  ],
}

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('finds a charity whichever way the name is spelled', async () => {
  stubApi(makeUser('super_admin')).handlers['/api/charities'] = () =>
    json(200, [row({}), row({ id: 'c2', nameAr: 'مؤسسة النور', licenseNumber: '0981/2018' })])
  open('/admin/charities')
  await screen.findByText('مؤسسة النور')
  type(/Search by charity/, 'الامل')
  expect(screen.queryByText('مؤسسة النور')).not.toBeInTheDocument()
  type(/Search by charity/, '٠٩٨١')
  expect(screen.getByText('مؤسسة النور')).toBeInTheDocument()
  expect(screen.queryByText('جمعية الأمل')).not.toBeInTheDocument()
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
  stubApi(admin).handlers['/api/charities/c1'] = () => json(200, charity)
  open('/admin/charities/c1')
  await screen.findByRole('button', { name: 'Deactivate' })
  expect(screen.queryByRole('button', { name: 'Password' })).not.toBeInTheDocument()
})
