import type { EncryptedEntry, EntryWrite, KdfMetadata } from '../types'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

function csrfToken(): string {
  return document.cookie.split('; ').find((row) => row.startsWith('cj_csrf='))?.split('=')[1] ?? ''
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(!['GET', 'HEAD'].includes(method) ? { 'X-CSRF-Token': csrfToken() } : {}),
      ...options.headers,
    },
  })
  if (!response.ok) {
    const payload = await response.json().catch(() => ({ detail: 'Request failed' }))
    throw new ApiError(response.status, typeof payload.detail === 'string' ? payload.detail : 'Request failed')
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export const api = {
  bootstrap: (email: string) => request<KdfMetadata>('/auth/bootstrap', { method: 'POST', body: JSON.stringify({ email }) }),
  register: (email: string, authVerifier: string, kdf: KdfMetadata) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ email, auth_verifier: authVerifier, kdf }) }),
  login: (email: string, authVerifier: string) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, auth_verifier: authVerifier }) }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
  listEntries: () => request<EncryptedEntry[]>('/journal'),
  createEntry: (entry: EntryWrite) => request<EncryptedEntry>('/journal', { method: 'POST', body: JSON.stringify(entry) }),
  updateEntry: (entry: EntryWrite) => request<EncryptedEntry>(`/journal/${entry.id}`, { method: 'PUT', body: JSON.stringify(entry) }),
  deleteEntry: (id: string) => request<void>(`/journal/${id}`, { method: 'DELETE' }),
  search: (token: string) => request<{ entries: EncryptedEntry[]; result_count: number; server_time_ms: number; observation_id: number }>('/search', { method: 'POST', body: JSON.stringify({ token }) }),
  metrics: () => request<Record<string, number>>('/search/metrics'),
  leakage: () => request<Record<string, unknown>>('/security/leakage'),
  compromiseView: () => request<Record<string, unknown>>('/security/compromise-view'),
  audit: () => request<Record<string, unknown>>('/security/audit'),
}

