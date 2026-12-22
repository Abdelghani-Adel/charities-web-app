import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { App } from '@/app'
import type { CurrentUser } from '@/auth/types'
import { createApp } from '@/router'
import { lists } from './lists'

export const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

/** A stand-in API holding one session. Handlers are keyed by URL, or by 'METHOD url'. */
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
      if (url === '/api/auth/me') {
        return server.user
          ? json(200, server.user)
          : json(401, { code: 'UNAUTHENTICATED', message: '' })
      }
      if (url === '/api/lists') return json(200, lists)
      throw new Error(`Unexpected call: ${url}`)
    }),
  )
  return server
}

export function open(path: string) {
  const app = createApp(createMemoryHistory({ initialEntries: [path] }))
  render(<App {...app} />)
  return { ...app, path: () => app.router.state.location.href }
}
