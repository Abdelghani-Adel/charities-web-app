import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { createRouter, type RouterHistory } from '@tanstack/react-router'
import { forgetUser } from './auth/session'
import { ErrorPage, NotFoundPage, PendingPage } from './components/status-page'
import { CONTENT_ID } from './layout/content-id'
import { ApiError, hasCode } from './lib/api'
import { routeTree } from './routeTree.gen'

export function createApp(history?: RouterHistory) {
  /** The session ended or needs a new password: run the guards again, they redirect. */
  const onError = (error: unknown) => {
    if (!hasCode(error, 'UNAUTHENTICATED', 'PASSWORD_CHANGE_REQUIRED')) return
    forgetUser(queryClient)
    void router.invalidate()
  }

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Asking again does not change a refusal
        retry: (failures, error) =>
          failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  })

  const router = createRouter({
    routeTree,
    history,
    context: { queryClient },
    defaultPreload: 'intent',
    scrollRestoration: true,
    scrollToTopSelectors: [`#${CONTENT_ID}`],
    defaultErrorComponent: ErrorPage,
    defaultNotFoundComponent: NotFoundPage,
    defaultPendingComponent: PendingPage,
  })

  return { router, queryClient }
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createApp>['router']
  }
}
