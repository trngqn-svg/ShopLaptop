import type { AuthResponse } from '../types/auth'
import type { ProblemDetails } from '../types/common'

// The single fetch wrapper (docs/architecture.md#frontend). The access token lives only in this module's memory;
// the refresh token is an httpOnly cookie the browser sends to /api/auth by itself.

// Shown to customers as is, so no status codes or technical words.
const SERVER_TROUBLE = 'We’re having trouble on our side. Please try again in a few minutes.'
const REQUEST_REFUSED = 'We couldn’t complete that request. Please try again.'
const NO_CONNECTION = 'We can’t reach the shop right now. Check your internet connection and try again.'

export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetails

  constructor(status: number, problem: ProblemDetails) {
    super(status >= 500 ? SERVER_TROUBLE : (problem.title ?? REQUEST_REFUSED))
    this.status = status
    this.problem = problem
  }
}

let accessToken: string | null = null
let refreshing: Promise<AuthResponse | null> | null = null
const listeners = new Set<(auth: AuthResponse | null) => void>()

export function setSession(auth: AuthResponse | null) {
  accessToken = auth?.accessToken ?? null
  listeners.forEach((listener) => listener(auth))
}

export function onSessionChange(listener: (auth: AuthResponse | null) => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Concurrent 401s share one refresh call, because each refresh token works only once.
export function refreshSession(): Promise<AuthResponse | null> {
  refreshing ??= fetch('/api/auth/refresh', { method: 'POST', credentials: 'same-origin' })
    .then(async (res) => (res.ok ? ((await res.json()) as AuthResponse) : null))
    .catch(() => null)
    .then((auth) => {
      setSession(auth)
      return auth
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

type Query = Record<string, string | number | boolean | number[] | string[] | undefined>

export function toQueryString(query: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue
    if (Array.isArray(value)) value.forEach((v) => params.append(key, String(v)))
    else params.set(key, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export async function api<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
    credentials: 'same-origin',
  }).catch((error: unknown) => {
    // fetch rejects with TypeError when there is no connection; an abort must stay an AbortError.
    throw error instanceof TypeError ? new Error(NO_CONNECTION, { cause: error }) : error
  })

  if (res.status === 401 && !retried && !path.startsWith('/api/auth/')) {
    if (await refreshSession()) return api<T>(path, options, true)
  }
  if (!res.ok) {
    const problem = (await res.json().catch(() => ({}))) as ProblemDetails
    throw new ApiError(res.status, problem)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}
