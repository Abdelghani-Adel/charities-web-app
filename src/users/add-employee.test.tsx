import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import i18n from '@/i18n'
import { json, listOf, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

it('says on the field that the username is taken, until it is changed', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers['/api/charities/c1/users?page=1'] = () => listOf([])
  server.handlers['POST /api/charities/c1/users'] = () =>
    json(409, { code: 'CONFLICT', message: '', details: { field: 'username' } })
  open('/charity/employees')
  fireEvent.click(await screen.findByRole('button', { name: 'Add employee' }))
  type(/Full name/, 'Hossam')
  type(/^Phone/, '011 4444 8888')
  type(/^Username/, 'alkheir.mona')
  type(/Initial password/, 'initial-pass-1')
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  const field = screen.getByLabelText(/^Username/)
  await waitFor(() => expect(field).toHaveAccessibleDescription('This username is already in use.'))
  type(/^Username/, 'alkheir.hossam')
  await waitFor(() => expect(field).toBeValid())
})
