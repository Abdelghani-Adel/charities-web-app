/** Error codes the API returns (backend-core: common/errors/app-error.ts), plus NETWORK for no answer. */
export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_LOCKED'
  | 'CHARITY_SUSPENDED'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'WEAK_PASSWORD'
  | 'FORBIDDEN'
  | 'BAD_ORIGIN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'DUPLICATE_AID'
  | 'BAD_FILE'
  | 'FILE_TOO_LARGE'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL'
  | 'NETWORK'

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly details?: unknown

  constructor(status: number, code: ApiErrorCode, message: string = code, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export const hasCode = (error: unknown, ...codes: ApiErrorCode[]) =>
  error instanceof ApiError && codes.includes(error.code)

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  // The browser sets the content type of a form itself, with its boundary
  const isJson = body !== undefined && !(body instanceof FormData)
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: isJson ? { ...headers, 'Content-Type': 'application/json' } : headers,
      body: isJson ? JSON.stringify(body) : (body as FormData | undefined),
    })
  } catch {
    throw new ApiError(0, 'NETWORK')
  }
  if (res.status === 204) return undefined as T

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // A proxy or gateway answers without our error body when the API is down
    if (!data?.code) throw new ApiError(res.status, res.status >= 500 ? 'NETWORK' : 'INTERNAL')
    throw new ApiError(res.status, data.code, data.message, data.details)
  }
  return data as T
}

/** How the API answers every list. */
export interface Page<T> {
  total: number
  pageSize: number
  items: T[]
}

/** Which page of a list to send, and how long pages are when not as usual. */
export interface Paging {
  page: number
  size?: number
}

/** Query string of the given values, leaving out the unset ones. */
export const toQuery = (values: object) =>
  new URLSearchParams(
    Object.entries(values)
      .filter(([, value]) => value !== undefined && value !== '')
      .map(([key, value]) => [key, String(value)]),
  )

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  /**
   * A list of people. The text searched for may be a name, National ID or phone, so it
   * goes in a header and not in the URL, which servers log. Headers take no Arabic.
   */
  getPeople: <T>(path: string, { q, ...filters }: { q: string }) =>
    request<T>(
      'GET',
      `${path}?${toQuery(filters)}`,
      undefined,
      q ? { 'X-Search': encodeURIComponent(q) } : {},
    ),
  post: <T = void>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T = void>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T = void>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T = void>(path: string) => request<T>('DELETE', path),
}
