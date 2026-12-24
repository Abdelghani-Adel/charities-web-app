import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { json, open, stubApi } from '@/test/app'
import { makeUser } from '@/test/users'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

/** From here on the API holds back its answers to addresses with `part` */
function holdBack(part: string) {
  const answer = globalThis.fetch
  const waiting: (() => void)[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.includes(part)) await new Promise<void>((go) => waiting.push(go))
    return answer(url, init)
  })
  return { waiting, letGo: () => act(async () => waiting.splice(0).forEach((go) => go())) }
}

const notices = { items: [], total: 0, pageSize: 25, counts: { unread: 0, read: 0 } }

it('shows that rows for another filter are on their way, and stops when they are here', async () => {
  const server = stubApi(makeUser('charity_owner'))
  server.handlers['/api/notifications?status=unread&page=1'] = () => json(200, notices)
  open('/charity/notifications')
  const unread = await screen.findByRole('button', { name: /Unread/ })
  await waitFor(() => expect(screen.queryByTestId('updating')).not.toBeInTheDocument())

  const slow = holdBack('/api/notifications?')
  fireEvent.click(unread)
  await screen.findByTestId('updating')
  await waitFor(() => expect(document.querySelector('[data-updating]')).toBeInTheDocument())
  await slow.letGo()
  await waitFor(() => expect(screen.queryByTestId('updating')).not.toBeInTheDocument())
  expect(document.querySelector('[data-updating]')).not.toBeInTheDocument()
})

it('stays away while the same rows are refreshed in the background', async () => {
  stubApi(makeUser('charity_owner'))
  const { queryClient } = open('/charity/notifications')
  await screen.findByRole('button', { name: /Unread/ })
  await waitFor(() => expect(screen.queryByTestId('updating')).not.toBeInTheDocument())

  const slow = holdBack('/api/notifications')
  void queryClient.invalidateQueries()
  await waitFor(() => expect(slow.waiting.length).toBeGreaterThan(0))
  expect(screen.queryByTestId('updating')).not.toBeInTheDocument()
  await slow.letGo()
})
