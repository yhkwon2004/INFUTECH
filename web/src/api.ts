import { useAuth } from './store'

export class ApiError extends Error { constructor(public status: number, message: string) { super(message) } }

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const token = useAuth.getState().token
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) }
  if (token) headers.Authorization = `Bearer ${token}`
  let body = init.body
  if (init.json !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(init.json) }
  const res = await fetch(`/api/v1${path}`, { ...init, headers, body })
  if (res.status === 401 && token) { useAuth.getState().logout(); throw new ApiError(401, '로그인이 만료되었습니다') }
  if (!res.ok) {
    let msg = res.statusText
    try { msg = (await res.json()).message || msg } catch { /* 본문 없음 */ }
    throw new ApiError(res.status, msg)
  }
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const post = <T = unknown>(path: string, json?: unknown) => api<T>(path, { method: 'POST', json: json ?? {} })
