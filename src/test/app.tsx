import { createBrowserHistory, type RouterHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { App } from '@/app'
import type { CurrentUser } from '@/auth/types'
import { createApp } from '@/router'
import { lists } from './lists'

export const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

/** The home pages before anything happened */
const home: Record<string, unknown> = {
  '/api/dashboard/charity': {
    people: 0,
    aidThisMonth: 0,
    latestAid: [],
    requests: { pending: 0, toComplete: 0 },
    openCases: 0,
  },
  '/api/dashboard/platform': {
    charities: 0,
    people: 0,
    flagged: 0,
    aidThisMonth: 0,
    overridden: 0,
    overriddenArea: null,
    requests: null,
    reports: null,
  },
  '/api/notifications/unread-count': { count: 0 },
  '/api/notifications?page=1': {
    items: [],
    total: 0,
    pageSize: 25,
    counts: { unread: 0, read: 0 },
  },
  '/api/audit-log?page=1': { items: [], total: 0, pageSize: 25 },
}

/**
 * A stand-in API holding one session. Handlers are keyed by URL, or by 'METHOD url'.
 * Lists of people are keyed by 'GET url' without the query; their handler gets the filters and search text.
 */
export function stubApi(initial: CurrentUser | null) {
  const server = {
    user: initial,
    handlers: {} as Record<string, (body: Record<string, string>) => Response>,
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const handler = server.handlers[`${init.method} ${url}`] ?? server.handlers[url]
      if (handler)
        return handler(
          init.body instanceof FormData
            ? (Object.fromEntries(init.body) as Record<string, string>)
            : init.body
              ? JSON.parse(init.body as string)
              : {},
        )
      const [path, query] = url.split('?')
      const list = init.method === 'GET' && server.handlers[`GET ${path}`]
      if (list) {
        const search = (init.headers as Record<string, string>)['X-Search'] ?? ''
        return list({
          ...Object.fromEntries(new URLSearchParams(query)),
          q: decodeURIComponent(search),
        })
      }
      if (url === '/api/auth/me') {
        return server.user
          ? json(200, server.user)
          : json(401, { code: 'UNAUTHENTICATED', message: '' })
      }
      if (url === '/api/lists') return json(200, lists)
      if (url in home) return json(200, home[url])
      throw new Error(`Unexpected call: ${url}`)
    }),
  )
  return server
}

/** The rows of a list, as the API sends a page of them. */
export const listOf = (items: unknown[], total = items.length) =>
  json(200, { items, total, pageSize: 25 })

let history: RouterHistory | undefined
afterEach(() => history?.destroy())

/** On the browser's own history, since nuqs reads the address from there. */
export function open(path: string) {
  window.history.replaceState(null, '', path)
  history = createBrowserHistory()
  const app = createApp(history)
  render(<App {...app} />)
  return { ...app, path: () => app.router.state.location.href }
}
