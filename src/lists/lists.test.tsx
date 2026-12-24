import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { lists } from '@/test/lists'
import { makeUser } from '@/test/users'
import type { Lists } from './api'

const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }))
// Radix opens a tab on mouse down
const openTab = async (name: string) =>
  fireEvent.mouseDown(await screen.findByRole('tab', { name }))
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('lets an admin with the permission add an aid category', async () => {
  const server = stubApi(
    makeUser('admin', { permissions: ['indigents.search', 'lists.manage'] }),
  )
  let current: Lists = lists
  const sent: unknown[] = []
  server.handlers['/api/lists'] = () => json(200, current)
  server.handlers['POST /api/lists/aid-categories'] = (body) => {
    sent.push(body)
    if (sent.length === 1)
      return json(409, { code: 'CONFLICT', message: '', details: { field: 'listName' } })
    const added = { ...lists.aidCategories[0], id: 'a2', nameAr: 'بطاطين' }
    current = { ...lists, aidCategories: [...lists.aidCategories, added] }
    return json(201, { id: 'a2' })
  }
  open('/admin/lists')
  await openTab('Aid categories (1)')
  await click('Add category')
  type(/^Name \(Arabic\)/, 'بطاطين')
  type(/^Measured in/, 'quantity')
  type(/^Repeat warning/, 'soon')
  await click('Add')
  await screen.findByText('Enter a whole number of days, up to 3650.')
  type(/^Repeat warning/, '١٨٠')
  await click('Add')
  await screen.findByText('This name is already on the list.')
  await click('Add')
  await screen.findByText('بطاطين')
  expect(sent[1]).toMatchObject({
    nameAr: 'بطاطين',
    unitType: 'quantity',
    duplicateWindowDays: 180,
  })
})

it('switches an area off', async () => {
  const server = stubApi(makeUser('super_admin'))
  let sent: unknown
  server.handlers['PUT /api/lists/districts/d1'] = (body) => {
    sent = body
    return new Response(null, { status: 204 })
  }
  const app = open('/admin/lists')
  await openTab('Areas (3)')
  await waitFor(() => expect(app.path()).toBe('/admin/lists?tab=districts'))
  await click('Edit الدهار')
  fireEvent.click(screen.getByRole('checkbox'))
  await click('Save changes')
  await waitFor(() =>
    expect(sent).toEqual({ nameAr: 'الدهار', nameEn: 'Dahar', isActive: false }),
  )
})

it('keeps the lists from an admin without the permission', async () => {
  stubApi(makeUser('admin'))
  open('/admin/lists')
  await screen.findByRole('heading', { name: i18n.t('status.forbidden.title') })
})

it('gives an admin the permission to manage lists', async () => {
  const server = stubApi(makeUser('super_admin'))
  let sent: unknown
  server.handlers['/api/admins?page=1'] = () =>
    listOf([
      {
        id: 'u7',
        fullName: 'خالد يوسف',
        username: 'khaled',
        phone: null,
        isActive: true,
        mustChangePassword: false,
        lastLoginAt: null,
        permissions: ['charities.manage'],
      },
    ])
  server.handlers['PUT /api/admins/u7/permissions'] = (body) => {
    sent = body
    return new Response(null, { status: 204 })
  }
  open('/admin/users')
  await click('Permissions')
  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByRole('checkbox', { name: /^Manage charities/ })).toBeChecked()
  fireEvent.click(within(dialog).getByRole('checkbox', { name: /Manage lists/ }))
  await click('Save changes')
  await waitFor(() =>
    expect(sent).toEqual({ permissions: ['charities.manage', 'lists.manage'] }),
  )
})

it('fixes the unit of a category once aid was recorded with it', async () => {
  const server = stubApi(makeUser('super_admin'))
  const [money] = lists.aidCategories
  const names = { nameAr: 'طعام', nameEn: 'Food' }
  server.handlers['/api/lists'] = () =>
    json(200, {
      ...lists,
      aidCategories: [
        { ...money, uses: { aid: 3 } },
        { ...money, ...names, id: 'a2', uses: { aid: 0 } },
      ],
    })
  open('/admin/lists')
  await openTab('Aid categories (2)')
  await click(`Edit ${money.nameAr}`)
  expect(screen.getByLabelText(/^Measured in/)).toBeDisabled()
  await click('Cancel')
  await click('Edit طعام')
  expect(screen.getByLabelText(/^Measured in/)).toBeEnabled()
})
