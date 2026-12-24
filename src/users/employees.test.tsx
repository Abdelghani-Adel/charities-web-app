import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import type { CharityUser } from '@/charities/api'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'

const account = (overrides: Partial<CharityUser>): CharityUser => ({
  id: 'u1',
  fullName: 'Ahmed',
  username: 'alkheir.owner',
  phone: '010 5555 1111',
  role: 'charity_owner',
  isActive: true,
  mustChangePassword: false,
  lastLoginAt: null,
  ...overrides,
})
const mona = account({
  id: 'u2',
  fullName: 'Mona',
  username: 'alkheir.mona',
  role: 'charity_employee',
})

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const rowOf = async (name: string) => within((await screen.findByText(name)).closest('tr')!)

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('opens the phone menu on the current page, not on signing out', async () => {
  stubApi(makeUser('charity_owner')).handlers['/api/charities/c1/users?page=1'] = () =>
    listOf([account({})])
  open('/charity/employees')
  fireEvent.click(await screen.findByRole('button', { name: 'Open menu' }))
  const menu = within(await screen.findByRole('dialog'))
  await waitFor(() => expect(menu.getByRole('link', { name: 'Employees' })).toHaveFocus())
})

it('lets an owner manage employees and their passwords, but not their own account', async () => {
  stubApi(makeUser('charity_owner')).handlers['/api/charities/c1/users?page=1'] = () =>
    listOf([account({}), mona])
  open('/charity/employees')
  const employee = await rowOf('Mona')
  expect(employee.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  expect(employee.getByRole('button', { name: 'Deactivate' })).toBeInTheDocument()
  expect(employee.getByRole('button', { name: 'Change password' })).toBeInTheDocument()
  expect((await rowOf('Ahmed')).queryByRole('button')).not.toBeInTheDocument()
})

it('gives the keyboard back to the button that opened a dialog', async () => {
  stubApi(makeUser('charity_owner')).handlers['/api/charities/c1/users?page=1'] = () =>
    listOf([account({})])
  open('/charity/employees')
  const opener = await screen.findByRole('button', { name: 'Add employee' })
  opener.focus()
  fireEvent.click(opener)
  fireEvent.keyDown(await screen.findByRole('dialog'), { key: 'Escape' })
  await waitFor(() => expect(opener).toHaveFocus())
})

it('adds an employee and shows them in the list', async () => {
  const server = stubApi(makeUser('charity_owner'))
  let users = [account({})]
  server.handlers['/api/charities/c1/users?page=1'] = () => listOf(users)
  server.handlers['POST /api/charities/c1/users'] = (body) => {
    users = [...users, account({ ...body, id: 'u3', role: 'charity_employee' })]
    return json(201, { id: 'u3' })
  }
  open('/charity/employees')
  fireEvent.click(await screen.findByRole('button', { name: 'Add employee' }))
  const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  submit()
  expect(await screen.findAllByText('This field is required.')).toHaveLength(2)
  expect(users).toHaveLength(1)

  type(/Full name/, 'Hossam')
  type(/^Phone/, '011 4444 8888')
  type(/^Username/, 'alkheir.hossam')
  type(/Initial password/, 'initial-pass-1')
  submit()
  await rowOf('Hossam')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('keeps what was typed when the click misses the dialog', async () => {
  stubApi(makeUser('charity_owner')).handlers['/api/charities/c1/users?page=1'] = () =>
    listOf([account({})])
  open('/charity/employees')
  fireEvent.click(await screen.findByRole('button', { name: 'Add employee' }))
  type(/Full name/, 'Hossam')
  // Radix starts listening for outside clicks a moment after opening
  await new Promise((resolve) => setTimeout(resolve, 10))
  const overlay = document.querySelector('[data-slot=dialog-overlay]')!
  fireEvent.pointerDown(overlay)
  fireEvent.click(overlay)
  await new Promise((resolve) => setTimeout(resolve, 10))
  expect(screen.getByLabelText(/Full name/)).toHaveValue('Hossam')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})
